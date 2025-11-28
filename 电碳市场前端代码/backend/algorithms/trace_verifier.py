import json
import hashlib
import os
from web3 import Web3
from typing import Dict, Any, Optional
from datetime import datetime

class CarbonTraceVerifier:
    def __init__(self, 
                 contract_address: str,
                 provider_url: str = "http://127.0.0.1:7545",
                 merkle_tree_file: str = None,
                 abi_file: str = None):
        """
        碳足迹溯源验证器
        
        Args:
            contract_address: 智能合约地址
            provider_url: 区块链节点URL
            merkle_tree_file: Merkle树文件路径（可选）
            abi_file: 合约ABI文件路径（可选）
        """
        self.contract_address = contract_address
        self.provider_url = provider_url
        
        # 获取当前文件所在目录的绝对路径
        current_dir = os.path.dirname(os.path.abspath(__file__))
        backend_dir = os.path.dirname(current_dir)  # backend目录
        
        # 加载Merkle树
        if merkle_tree_file is None:
            # 尝试多个可能的路径
            possible_merkle_files = [
                "..\\DID\\merkle_trees\\chain_merkle_tree_2025-10-18T21-47-01-615872.json",
                os.path.join(backend_dir, "storage", "did", "merkle_trees", "chain_merkle_tree_latest.json")
            ]
            merkle_tree_file = None
            for path in possible_merkle_files:
                if os.path.exists(path):
                    merkle_tree_file = path
                    break
            
            if merkle_tree_file is None:
                # 如果找不到，尝试查找最新的merkle树文件
                merkle_dir = "..//DID//merkle_trees"
                if not os.path.exists(merkle_dir):
                    merkle_dir = os.path.join(backend_dir, "storage", "did", "merkle_trees")
                
                if os.path.exists(merkle_dir):
                    merkle_files = [f for f in os.listdir(merkle_dir) if f.endswith('.json') and 'merkle' in f.lower()]
                    if merkle_files:
                        merkle_files.sort(reverse=True)  # 最新的在前
                        merkle_tree_file = os.path.join(merkle_dir, merkle_files[0])
        
        if merkle_tree_file and os.path.exists(merkle_tree_file):
            with open(merkle_tree_file, "r", encoding='utf-8') as file:
                self.merkle_tree = json.load(file)
        else:
            self.merkle_tree = None
        
        # 初始化区块链连接
        self.w3 = Web3(Web3.HTTPProvider(self.provider_url))
        if not self.w3.is_connected():
            raise ConnectionError("无法连接到区块链节点")
        
        # 加载合约ABI
        if abi_file is None:
            possible_abi_files = [
                "..\\DID\\CarbonTraceContract_abi.json",
                os.path.join(backend_dir, "storage", "CarbonTraceContract_abi.json")
            ]
            abi_file = None
            for path in possible_abi_files:
                if os.path.exists(path):
                    abi_file = path
                    break
        
        if abi_file and os.path.exists(abi_file):
            with open(abi_file, "r", encoding='utf-8') as file:
                self.contract_abi = file.read()
        else:
            # 如果找不到ABI文件，使用空字符串（会导致后续错误，但不会在初始化时崩溃）
            self.contract_abi = "[]"
        
        self.contract = self.w3.eth.contract(
            address=Web3.to_checksum_address(contract_address),
            abi=self.contract_abi
        )
    
    def calculate_data_hash(self, data: str) -> str:
        """
        计算数据的SHA256哈希值
        
        Args:
            data: 原始数据字符串
            
        Returns:
            str: 数据的十六进制哈希值
        """
        return hashlib.sha256(data.encode('utf-8')).hexdigest()
    
    def get_participant_type_from_did(self, did: str) -> str:
        """
        从DID中提取参与方类型
        
        Args:
            did: DID标识符
            
        Returns:
            str: 参与方类型
        """
        parts = did.split(':')
        return parts[2] if len(parts) > 2 else "unknown"
    
    def verify_merkle_proof(self, data_hash: str, proof: list, root_hash: str) -> bool:
        """
        验证Merkle证明
        
        Args:
            data_hash: 数据哈希
            proof: Merkle证明路径
            root_hash: 根哈希
            
        Returns:
            bool: 证明是否有效
        """
        current_hash = data_hash
        
        for step in proof:
            sibling_hash = step["hash"]
            position = step["position"]
            
            if position == "left":
                # 当前节点在左，兄弟节点在右
                combined = current_hash + sibling_hash
            else:
                # 当前节点在右，兄弟节点在左
                combined = sibling_hash + current_hash
            
            current_hash = self.calculate_data_hash(combined)
        
        if not current_hash.startswith('0x'):
                current_hash = '0x' + current_hash

        return current_hash == root_hash
    
    def get_blockchain_root_hash(self, participant_type: str) -> Optional[str]:
        """
        从区块链获取指定参与方类型的根哈希
        
        Args:
            participant_type: 参与方类型
            
        Returns:
            str: 根哈希，如果失败返回None
        """
        try:
            if participant_type == "power_plant":
                root_hash_bytes = self.contract.functions.power_plantRootHash().call()
            elif participant_type == "carbon_exchange":
                root_hash_bytes = self.contract.functions.carbon_exchangeRootHash().call()
            elif participant_type == "regulator":
                root_hash_bytes = self.contract.functions.regulatorRootHash().call()
            else:
                return None
            
            return Web3.to_hex(root_hash_bytes) if root_hash_bytes else None
            
        except Exception as e:
            print(f"从区块链获取根哈希失败: {e}")
            return None
    
    def find_data_in_merkle_tree(self, merkle_tree: Dict[str, Any], data_hash: str, 
                               participant_type: str) -> Optional[Dict[str, Any]]:
        """
        在Merkle树中查找数据
        
        Args:
            merkle_tree: Merkle树数据
            data_hash: 数据哈希
            participant_type: 参与方类型
            
        Returns:
            dict: 包含数据和证明的信息，如果未找到返回None
        """
        if participant_type not in merkle_tree:
            return None
        
        level_info = merkle_tree[participant_type]
        
        # 检查数据哈希是否存在
        if data_hash not in level_info.get("proofs", {}):
            return None
        
        # 获取数据引用信息
        data_ref = None
        for ref in level_info.get("data_references", []):
            if ref["data_hash"] == data_hash:
                data_ref = ref
                break
        
        if not data_ref:
            return None
        
        return {
            "data_reference": data_ref,
            "proof": level_info["proofs"][data_hash],
            "level_root_hash": level_info["root_hash"],
            "level_info": level_info
        }
    
    def verify_data_traceability(self, raw_data: str, user_did: str) -> Dict[str, Any]:
        """
        验证数据的可追溯性
        
        Args:
            raw_data: 原始数据字符串
            user_did: 用户DID标识符
            
        Returns:
            dict: 验证结果
        """
        result = {
            "success": False,
            "message": "",
            "data_hash": "",
            "participant_type": "",
            "blockchain_root_hash": "",
            "merkle_root_hash": "",
            "proof_valid": False,
            "blockchain_match": False,
            "data_did": "",
            "verification_timestamp": datetime.now().isoformat()
        }
        
        try:
            # 1. 计算数据哈希
            data_hash = self.calculate_data_hash(raw_data)
            result["data_hash"] = data_hash
            
            # 2. 确定参与方类型
            participant_type = self.get_participant_type_from_did(user_did)
            result["participant_type"] = participant_type
            
            if participant_type == "unknown":
                result["message"] = "无法从DID识别参与方类型"
                return result
            
            # 3. 从区块链获取根哈希
            blockchain_root = self.get_blockchain_root_hash(participant_type)
            if not blockchain_root:
                result["message"] = "无法从区块链获取根哈希"
                return result
            result["blockchain_root_hash"] = blockchain_root
            
            merkle_tree = self.merkle_tree
            
            # 4. 在Merkle树中查找数据
            data_info = self.find_data_in_merkle_tree(merkle_tree, data_hash, participant_type)
            if not data_info["level_root_hash"].startswith('0x'):
                data_info["level_root_hash"] = '0x' + data_info["level_root_hash"]
            if not data_info:
                result["message"] = "数据未在Merkle树中找到"
                return result
            
            # 5. 验证Merkle证明
            proof_valid = self.verify_merkle_proof(
                data_hash, 
                data_info["proof"], 
                data_info["level_root_hash"]
            )
            result["proof_valid"] = proof_valid
            result["merkle_root_hash"] = data_info["level_root_hash"]
            result["data_did"] = data_info["data_reference"]["did"]
            
            # 6. 验证区块链根哈希与Merkle树根哈希是否匹配
            blockchain_match = (blockchain_root == data_info["level_root_hash"])
            result["blockchain_match"] = blockchain_match
            
            # 7. 综合验证结果
            if proof_valid and blockchain_match:
                result["success"] = True
                result["message"] = "数据溯源验证成功"
            else:
                result["message"] = "数据溯源验证失败"
                
                if not proof_valid:
                    result["message"] += " - Merkle证明无效"
                if not blockchain_match:
                    result["message"] += " - 区块链根哈希不匹配"
            
            return result
            
        except Exception as e:
            result["message"] = f"验证过程中发生错误: {str(e)}"
            return result
    
    def batch_verify_data(self, data_list: list) -> Dict[str, Any]:
        """
        批量验证数据
        
        Args:
            data_list: 数据列表，每个元素为 (raw_data, user_did) 元组
            
        Returns:
            dict: 批量验证结果
        """
        batch_result = {
            "total_count": len(data_list),
            "success_count": 0,
            "failed_count": 0,
            "results": [],
            "verification_timestamp": datetime.now().isoformat()
        }
        
        for raw_data, user_did in data_list:
            verification_result = self.verify_data_traceability(raw_data, user_did)
            batch_result["results"].append(verification_result)
            
            if verification_result["success"]:
                batch_result["success_count"] += 1
            else:
                batch_result["failed_count"] += 1
        
        return batch_result
    
    def get_did_by_data(self, raw_data: str, participant_type: str) -> Optional[str]:
        '''
        根据原数据溯源did
        Args:
            raw_data: 原数据，participant_type: 用户类型
            
        Returns:
            str: 对应DID
        
        '''
        try:
            if participant_type == "power_plant":
                Metadata = self.contract.functions.Getpower_plantMetaData().call()
            elif participant_type == "carbon_exchange":
                Metadata = self.contract.functions.Getcarbon_exchangeMetaData().call()
            elif participant_type == "regulator":
                Metadata = self.contract.functions.GetregulatorMetaData().call()
            else:
                return None
            
            target_hash = self.calculate_data_hash(raw_data)
            for item in Metadata:
                if item[1].hex() == target_hash:
                    return item[0]
            return None
            
        except Exception as e:
            print(f"从区块链获取根哈希失败: {e}")
            return None