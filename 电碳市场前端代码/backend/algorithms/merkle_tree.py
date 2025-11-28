import hashlib
import json
import os
from typing import List, Dict, Any, Tuple
from datetime import datetime

class ChainMerkleTree:
    def __init__(self, signed_data_dir=None, merkle_tree_dir=None):
        """
        初始化链式Merkle树构建器
        
        Args:
            signed_data_dir: 签名数据存储目录
            merkle_tree_dir: Merkle树存储目录
        """
        # 获取当前文件所在目录的绝对路径
        current_dir = os.path.dirname(os.path.abspath(__file__))
        backend_dir = os.path.dirname(current_dir)  # backend目录
        
        # 设置默认路径
        if signed_data_dir is None:
            default_signed_dir = "..//DID//file_data//"
            if os.path.exists(default_signed_dir):
                self.signed_data_dir = default_signed_dir
            else:
                self.signed_data_dir = os.path.join(backend_dir, "storage", "did", "file_data")
        else:
            self.signed_data_dir = signed_data_dir
        
        if merkle_tree_dir is None:
            default_merkle_dir = "..//DID//merkle_trees"
            if os.path.exists(default_merkle_dir):
                self.merkle_tree_dir = default_merkle_dir
            else:
                self.merkle_tree_dir = os.path.join(backend_dir, "storage", "did", "merkle_trees")
        else:
            self.merkle_tree_dir = merkle_tree_dir
        
        os.makedirs(self.signed_data_dir, exist_ok=True)
        os.makedirs(self.merkle_tree_dir, exist_ok=True)
    
    def load_signed_data(self, file_path=None):
        """
        加载签名数据
        
        Args:
            file_path: 特定文件路径，如果为None则加载目录下所有文件
            
        Returns:
            list: 签名数据包列表
        """
        signed_data_list = []
        
        if file_path and os.path.exists(file_path):
            # 加载单个文件
            with open(file_path, 'r', encoding='utf-8') as f:
                signed_data = json.load(f)
                signed_data_list.append(signed_data)
        else:
            # 加载目录下所有签名数据文件
            if os.path.exists(self.signed_data_dir):
                for filename in os.listdir(self.signed_data_dir):
                    if filename.endswith('.json'):
                        file_path = os.path.join(self.signed_data_dir, filename)
                        with open(file_path, 'r', encoding='utf-8') as f:
                            signed_data = json.load(f)
                            signed_data_list.append(signed_data)
        
        return signed_data_list
    
    def calculate_hash(self, data):
        """
        计算数据的SHA256哈希值
        
        Args:
            data: 要哈希的数据
            
        Returns:
            str: 数据的十六进制哈希值
        """
        if isinstance(data, dict) or isinstance(data, list):
            data_str = json.dumps(data, sort_keys=True, ensure_ascii=False)
        else:
            data_str = str(data)
        
        return hashlib.sha256(data_str.encode('utf-8')).hexdigest()
    
    def build_merkle_tree(self, data_hashes):
        """
        构建标准的Merkle树
    
        Args:
            data_hashes: 数据哈希列表
        
        Returns:
            tuple: (根哈希, 树结构, 证明字典)
        """
        if not data_hashes:
            return "", {}, {}
    
        # 确保至少有4个叶子节点，如果不足则复制最后一个节点
        while len(data_hashes) < 4:
            data_hashes.append(data_hashes[-1])
    
        # 如果节点数为奇数，复制最后一个节点
        if len(data_hashes) % 2 != 0:
            data_hashes.append(data_hashes[-1])
    
        # 构建树结构
        tree = {}
        current_level = data_hashes
        level = 0
        tree[level] = current_level
    
        # 为每个叶子节点初始化证明（只初始化叶子节点）
        proofs = {hash_val: [] for hash_val in data_hashes}
    
        # 逐层构建树
        while len(current_level) > 1:
            next_level = []
        
            for i in range(0, len(current_level), 2):
                left = current_level[i]
                right = current_level[i+1] if i+1 < len(current_level) else current_level[i]
            
                # 计算父节点哈希
                parent_hash = self.calculate_hash(left + right)
                next_level.append(parent_hash)
        
            level += 1
            tree[level] = next_level
            current_level = next_level
        
        for leaf_index in range(len(tree[0])):
            current_index = leaf_index
            proof = []
        
            # 从第0层（叶子层）开始，逐层向上构建proof
            for level in range(len(tree) - 1):
                current_level_nodes = tree[level]
            
                # 确定兄弟节点的位置
                if current_index % 2 == 0:  # 当前节点是左节点
                    sibling_index = current_index + 1
                    position = "left"  # 兄弟节点在右边
                else:  # 当前节点是右节点
                    sibling_index = current_index - 1
                    position = "right"  # 兄弟节点在左边
            
                # 如果兄弟节点存在，添加到proof中
                if sibling_index < len(current_level_nodes):
                    proof.append({
                        "position": position,
                        "hash": current_level_nodes[sibling_index]
                    })
                else:
                    # 如果没有兄弟节点（奇数个节点的情况），与本身做hash
                    proof.append({
                        "position": "left",
                        "hash": current_level_nodes[current_index]
                    })
            
                # 计算在上一层的索引
                current_index = current_index // 2
            proofs[tree[0][leaf_index]] = proof
        
        root_hash = current_level[0] if current_level else ""
        return root_hash, tree, proofs
    
    def build_chain_merkle_tree(self, signed_data_list):
        """
        构建链式层级Merkle树
        
        发电企业Merkle树根节点 -> 碳交易所Merkle树叶子节点
        碳交易所Merkle树根节点 -> 监管机构Merkle树叶子节点
        
        Args:
            signed_data_list: 签名数据包列表
            
        Returns:
            dict: 链式Merkle树结构
        """
        # 按参与方类型分组数据
        power_plant_data = []
        carbon_exchange_data = []
        regulator_data = []
        
        for signed_data in signed_data_list:
            # 从DID中提取参与方类型
            did_parts = signed_data["did"].split(":")
            participant_type = did_parts[2] if len(did_parts) > 2 else ""
            
            if participant_type == "power_plant":
                power_plant_data.append(signed_data)
            elif participant_type == "carbon_exchange":
                carbon_exchange_data.append(signed_data)
            elif participant_type == "regulator":
                regulator_data.append(signed_data)
        
        # 构建发电企业Merkle树
        power_hashes = [data["data_hash"] for data in power_plant_data]
        power_root, power_tree, power_proofs = self.build_merkle_tree(power_hashes)
        
        # 构建碳交易所Merkle树（包含发电企业根节点作为叶子节点）
        exchange_hashes = [data["data_hash"] for data in carbon_exchange_data]
        exchange_hashes.append(power_root)  # 将发电企业根节点作为叶子节点
        exchange_root, exchange_tree, exchange_proofs = self.build_merkle_tree(exchange_hashes)
        
        # 构建监管机构Merkle树（包含碳交易所根节点作为叶子节点）
        regulator_hashes = [data["data_hash"] for data in regulator_data]
        regulator_hashes.append(exchange_root)  # 将碳交易所根节点作为叶子节点
        regulator_root, regulator_tree, regulator_proofs = self.build_merkle_tree(regulator_hashes)
        
        # 构建完整的链式Merkle树结构
        chain_tree = {
            "timestamp": datetime.now().isoformat(),
            "chain_structure": "power_plant -> carbon_exchange -> regulator",
            "power_plant": {
                "root_hash": power_root,
                "data_count": len(power_plant_data),
                "tree_structure": power_tree,
                "proofs": power_proofs,
                "data_references": [
                    {
                        "did": data["did"],
                        "data_hash": data["data_hash"],
                        "data_type": data.get("data_type", "unknown"),
                        "timestamp": data["timestamp"]
                    } for data in power_plant_data
                ]
            },
            "carbon_exchange": {
                "root_hash": exchange_root,
                "data_count": len(carbon_exchange_data),
                "tree_structure": exchange_tree,
                "proofs": exchange_proofs,
                "data_references": [
                    {
                        "did": data["did"],
                        "data_hash": data["data_hash"],
                        "data_type": data.get("data_type", "unknown"),
                        "timestamp": data["timestamp"]
                    } for data in carbon_exchange_data
                ],
                "power_plant_root_included": power_root
            },
            "regulator": {
                "root_hash": regulator_root,
                "data_count": len(regulator_data),
                "tree_structure": regulator_tree,
                "proofs": regulator_proofs,
                "data_references": [
                    {
                        "did": data["did"],
                        "data_hash": data["data_hash"],
                        "data_type": data.get("data_type", "unknown"),
                        "timestamp": data["timestamp"]
                    } for data in regulator_data
                ],
                "carbon_exchange_root_included": exchange_root
            },
            "final_root_hash": regulator_root
        }
        
        return chain_tree
    
    def save_merkle_tree(self, merkle_tree, filename=None):
        """
        保存Merkle树到文件
        
        Args:
            merkle_tree: Merkle树结构
            filename: 文件名（可选）
            
        Returns:
            str: 保存的文件路径
        """
        if filename is None:
            timestamp = merkle_tree["timestamp"].replace(":", "-").replace(".", "-")
            filename = f"chain_merkle_tree_{timestamp}.json"
        
        file_path = os.path.join(self.merkle_tree_dir, filename)
        
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(merkle_tree, f, ensure_ascii=False, indent=2)
        
        return file_path
    
    def verify_merkle_proof(self, data_hash, proof, root_hash):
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
                current_hash = self.calculate_hash(current_hash + sibling_hash)
            else:
                # 当前节点在右，兄弟节点在左
                current_hash = self.calculate_hash(sibling_hash + current_hash)
        
        return current_hash == root_hash
    
    def generate_chain_proof(self, chain_tree, target_data_hash, target_level):
        """
        为特定数据生成链式Merkle证明
        
        Args:
            chain_tree: 链式Merkle树
            target_data_hash: 目标数据哈希
            target_level: 目标数据所在层级
            
        Returns:
            dict: 链式证明信息
        """
        if target_level not in ["power_plant", "carbon_exchange", "regulator"]:
            return {"error": f"无效的层级: {target_level}"}
        
        # 验证目标层级的数据
        level_info = chain_tree[target_level]
        
        if target_data_hash not in level_info["proofs"]:
            return {"error": f"数据哈希不存在于该层级: {target_data_hash}"}
        
        # 获取层级内的证明
        level_proof = level_info["proofs"][target_data_hash]
        level_root = level_info["root_hash"]
        
        # 验证层级内证明
        level_valid = self.verify_merkle_proof(target_data_hash, level_proof, level_root)
        
        # 构建链式证明
        chain_proof = {
            "target_data_hash": target_data_hash,
            "target_level": target_level,
            "level_proof": level_proof,
            "level_root": level_root,
            "level_valid": level_valid
        }
        
        # 添加链式证明（从目标层级到最终根哈希）
        if target_level == "power_plant":
            # 发电企业 -> 碳交易所
            power_root = level_root
            exchange_info = chain_tree["carbon_exchange"]
            
            # 找到发电企业根节点在碳交易所Merkle树中的证明
            if power_root in exchange_info["proofs"]:
                exchange_proof = exchange_info["proofs"][power_root]
                exchange_root = exchange_info["root_hash"]
                exchange_valid = self.verify_merkle_proof(power_root, exchange_proof, exchange_root)
                
                chain_proof["exchange_proof"] = exchange_proof
                chain_proof["exchange_root"] = exchange_root
                chain_proof["exchange_valid"] = exchange_valid
                
                # 碳交易所 -> 监管机构
                regulator_info = chain_tree["regulator"]
                
                if exchange_root in regulator_info["proofs"]:
                    regulator_proof = regulator_info["proofs"][exchange_root]
                    final_root = regulator_info["root_hash"]
                    regulator_valid = self.verify_merkle_proof(exchange_root, regulator_proof, final_root)
                    
                    chain_proof["regulator_proof"] = regulator_proof
                    chain_proof["final_root"] = final_root
                    chain_proof["regulator_valid"] = regulator_valid
                    chain_proof["full_chain_valid"] = level_valid and exchange_valid and regulator_valid
        
        elif target_level == "carbon_exchange":
            # 碳交易所 -> 监管机构
            exchange_root = level_root
            regulator_info = chain_tree["regulator"]
            
            if exchange_root in regulator_info["proofs"]:
                regulator_proof = regulator_info["proofs"][exchange_root]
                final_root = regulator_info["root_hash"]
                regulator_valid = self.verify_merkle_proof(exchange_root, regulator_proof, final_root)
                
                chain_proof["regulator_proof"] = regulator_proof
                chain_proof["final_root"] = final_root
                chain_proof["regulator_valid"] = regulator_valid
                chain_proof["full_chain_valid"] = level_valid and regulator_valid
        
        elif target_level == "regulator":
            # 监管机构已经是最高层级
            chain_proof["final_root"] = level_root
            chain_proof["full_chain_valid"] = level_valid
        
        return chain_proof