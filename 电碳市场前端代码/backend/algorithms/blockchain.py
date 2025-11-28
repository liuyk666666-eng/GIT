import json
import os
from web3 import Web3
from typing import List, Dict, Any, Optional
from datetime import datetime
import hashlib

class CarbonTraceBlockchain:
    def __init__(self, contract_address, provider_url="http://127.0.0.1:7545"):
        """
        初始化碳足迹溯源区块链接口
        
        Args:
            contract_address: 合约地址
            provider_url: 区块链节点URL
        """
        self.provider_url = provider_url
        self.w3 = Web3(Web3.HTTPProvider(self.provider_url))
        assert self.w3.is_connected(), "连接Ganache失败"
        self.contract_address = Web3.to_checksum_address(contract_address)
        
        # 合约ABI
        with open("..\\DID\\CarbonTraceContract_abi.json", "r", encoding='utf-8') as file:
            self.contract_abi = file.read()

        # 初始化合约
        self.contract = self.w3.eth.contract(
            address=self.contract_address,
            abi=self.contract_abi
        )
        
        # 账户管理
        self.account = None
        self.private_key = None
    
    def set_account(self, private_key):
        """
        设置交易账户
        
        Args:
            private_key: 私钥
        """
        self.private_key = private_key
        self.account = self.w3.eth.account.from_key(private_key)
    
    def _build_transaction(self, function_call, value=0):
        """
        构建交易
        
        Args:
            function_call: 合约函数调用
            value: 交易金额
            
        Returns:
            dict: 交易字典
        """
        if not self.account:
            raise ValueError("账户未设置")
        
        return function_call.build_transaction({
            'from': self.account.address,
            'nonce': self.w3.eth.get_transaction_count(self.account.address),
            'gas': 3000000,
            'gasPrice': self.w3.eth.gas_price,
            'value': value
        })
    
    def _send_transaction(self, transaction):
        """
        发送交易
        
        Args:
            transaction: 交易字典
            
        Returns:
            str: 交易哈希
        """
        signed_txn = self.w3.eth.account.sign_transaction(transaction, self.private_key)
        tx_hash = self.w3.eth.send_raw_transaction(signed_txn.raw_transaction)
        return tx_hash.hex()
    
    #存储加密原始数据
    def store_encrypted_file_data(self, did, encrypted_data, data_type):
        """
        存储加密文件数据到区块链
    
        Args:
            did: 数据标识符
            encrypted_data: 加密后的文件数据（字符串）
            data_type: 数据类型，默认为"encrypted_file"
        
        Returns:
            str: 交易哈希
        """
        # 构建数据记录
        data_record = (did, encrypted_data, data_type)
    
        transaction = self._build_transaction(
            self.contract.functions.StoreData(data_record)
        )
    
        return self._send_transaction(transaction)
        
    def get_encrypted_file_data(self, did):
        """
        简化版本：直接通过映射读取数据，不发送交易
        """
        try:
            # 直接调用公共映射的getter函数
            data_record = self.contract.functions.DataRecords(did).call()

            return {
                'did': data_record[0],
                'encrypted_data': data_record[1],
                'data_type': data_record[2]
            }
        except Exception as e:
            print(f"获取数据失败: {e}")
            return None
    
    def batch_store_encrypted_files(self, file_data_list):
        """
        批量存储多个加密文件数据到区块链

        Args:
            file_data_list: 文件数据列表，每个元素为 (did, encrypted_data, data_type) 元组

        Returns:
            dict: 存储结果，包含每个文件的交易哈希
        """
        results = {}

        for did, encrypted_data, data_type in file_data_list:
            try:
                tx_hash = self.store_encrypted_file_data(did, encrypted_data, data_type)
                results[did] = {
                    'success': True,
                    'transaction_hash': tx_hash
                }
            except Exception as e:
                results[did] = {
                    'success': False,
                    'error': str(e)
                }

        return results
        
    # 发电企业相关方法
    def store_power_plant_root_hash(self, root_hash_hex):
        """
        存储发电企业根哈希
        
        Args:
            root_hash_hex: 根哈希（十六进制字符串）
            
        Returns:
            str: 交易哈希
        """
        root_hash_bytes = Web3.to_bytes(hexstr=root_hash_hex)
        
        transaction = self._build_transaction(
            self.contract.functions.Storepower_plantRootHash(root_hash_bytes)
        )
        
        return self._send_transaction(transaction)
    
    def get_power_plant_root_hash(self):
        """
        获取发电企业根哈希
        
        Returns:
            str: 根哈希（十六进制字符串）
        """
        root_hash_bytes = self.contract.functions.power_plantRootHash().call()
        return Web3.to_hex(root_hash_bytes)
    
    def store_power_plant_metadata(self, metadata_records):
        """
        存储发电企业元数据
        
        Args:
            metadata_records: 元数据记录列表
            
        Returns:
            str: 交易哈希
        """
        # 转换元数据格式
        formatted_records = []
        for record in metadata_records:
            formatted_records.append((
                record['did'],
                Web3.to_bytes(hexstr=record['data_hash']),
                record['data_type'],
                record['timestamp']
            ))
        
        transaction = self._build_transaction(
            self.contract.functions.Storepower_plantMetaData(formatted_records)
        )
        
        return self._send_transaction(transaction)
    
    def get_power_plant_metadata(self):
        """
        获取发电企业元数据
        
        Returns:
            list: 元数据记录列表
        """
        # 调用需要交易的方法（因为合约中定义为nonpayable）
        transaction = self._build_transaction(
            self.contract.functions.Getpower_plantMetaData()
        )
        tx_hash = self._send_transaction(transaction)
        
        # 等待交易确认后，从事件中获取数据或直接查询状态
        # 这里简化处理，实际应该监听事件
        records_count = self.contract.functions.power_plantMetaDataRecords.length().call()
        metadata = []
        
        for i in range(records_count):
            record = self.contract.functions.power_plantMetaDataRecords(i).call()
            metadata.append({
                'did': record[0],
                'data_hash': Web3.to_hex(record[1]),
                'data_type': record[2],
                'timestamp': record[3]
            })
        
        return metadata
    
    # 碳交易所相关方法
    def store_carbon_exchange_root_hash(self, root_hash_hex):
        """
        存储碳交易所根哈希
        
        Args:
            root_hash_hex: 根哈希（十六进制字符串）
            
        Returns:
            str: 交易哈希
        """
        root_hash_bytes = Web3.to_bytes(hexstr=root_hash_hex)
        
        transaction = self._build_transaction(
            self.contract.functions.Storecarbon_exchangeRootHash(root_hash_bytes)
        )
        
        return self._send_transaction(transaction)
    
    def get_carbon_exchange_root_hash(self):
        """
        获取碳交易所根哈希
        
        Returns:
            str: 根哈希（十六进制字符串）
        """
        root_hash_bytes = self.contract.functions.carbon_exchangeRootHash().call()
        return Web3.to_hex(root_hash_bytes)
    
    def store_carbon_exchange_metadata(self, metadata_records):
        """
        存储碳交易所元数据
        
        Args:
            metadata_records: 元数据记录列表
            
        Returns:
            str: 交易哈希
        """
        formatted_records = []
        for record in metadata_records:
            formatted_records.append((
                record['did'],
                Web3.to_bytes(hexstr=record['data_hash']),
                record['data_type'],
                record['timestamp']
            ))
        
        transaction = self._build_transaction(
            self.contract.functions.Storecarbon_exchangeMetaData(formatted_records)
        )
        
        return self._send_transaction(transaction)
    
    def get_carbon_exchange_metadata(self):
        """
        获取碳交易所元数据
        
        Returns:
            list: 元数据记录列表
        """
        transaction = self._build_transaction(
            self.contract.functions.Getcarbon_exchangeMetaData()
        )
        tx_hash = self._send_transaction(transaction)
        
        records_count = self.contract.functions.carbon_exchangeMetaDataRecords.length().call()
        metadata = []
        
        for i in range(records_count):
            record = self.contract.functions.carbon_exchangeMetaDataRecords(i).call()
            metadata.append({
                'did': record[0],
                'data_hash': Web3.to_hex(record[1]),
                'data_type': record[2],
                'timestamp': record[3]
            })
        
        return metadata
    
    # 监管机构相关方法
    def store_regulator_root_hash(self, root_hash_hex):
        """
        存储监管机构根哈希
        
        Args:
            root_hash_hex: 根哈希（十六进制字符串）
            
        Returns:
            str: 交易哈希
        """
        root_hash_bytes = Web3.to_bytes(hexstr=root_hash_hex)
        
        transaction = self._build_transaction(
            self.contract.functions.StoreregulatorRootHash(root_hash_bytes)
        )
        
        return self._send_transaction(transaction)
    
    def get_regulator_root_hash(self):
        """
        获取监管机构根哈希
        
        Returns:
            str: 根哈希（十六进制字符串）
        """
        root_hash_bytes = self.contract.functions.regulatorRootHash().call()
        return Web3.to_hex(root_hash_bytes)
    
    def store_regulator_metadata(self, metadata_records):
        """
        存储监管机构元数据
        
        Args:
            metadata_records: 元数据记录列表
            
        Returns:
            str: 交易哈希
        """
        formatted_records = []
        for record in metadata_records:
            formatted_records.append((
                record['did'],
                Web3.to_bytes(hexstr=record['data_hash']),
                record['data_type'],
                record['timestamp']
            ))
        
        transaction = self._build_transaction(
            self.contract.functions.StoreregulatorMetaData(formatted_records)
        )
        
        return self._send_transaction(transaction)
    
    def get_regulator_metadata(self):
        """
        获取监管机构元数据
        
        Returns:
            list: 元数据记录列表
        """
        transaction = self._build_transaction(
            self.contract.functions.GetregulatorMetaData()
        )
        tx_hash = self._send_transaction(transaction)
        
        records_count = self.contract.functions.regulatorMetaDataRecords.length().call()
        metadata = []
        
        for i in range(records_count):
            record = self.contract.functions.regulatorMetaDataRecords(i).call()
            metadata.append({
                'did': record[0],
                'data_hash': Web3.to_hex(record[1]),
                'data_type': record[2],
                'timestamp': record[3]
            })
        
        return metadata
    
    def store_complete_chain_data(self, chain_tree):
        """
        存储完整的链式数据到区块链
        
        Args:
            chain_tree: 链式Merkle树数据
            
        Returns:
            dict: 存储结果
        """
        results = {}
        
        # 存储发电企业数据
        if 'power_plant' in chain_tree:
            power_info = chain_tree['power_plant']
            
            # 存储根哈希
            tx_hash = self.store_power_plant_root_hash(power_info['root_hash'])
            results['power_plant_root'] = tx_hash
            
            # 存储元数据
            metadata_records = []
            for ref in power_info['data_references']:
                metadata_records.append({
                    'did': ref['did'],
                    'data_hash': ref['data_hash'],
                    'data_type': ref['data_type'],
                    'timestamp': int(datetime.fromisoformat(ref['timestamp']).timestamp())
                })
            
            tx_hash = self.store_power_plant_metadata(metadata_records)
            results['power_plant_metadata'] = tx_hash
        
        # 存储碳交易所数据
        if 'carbon_exchange' in chain_tree:
            exchange_info = chain_tree['carbon_exchange']
            
            # 存储根哈希
            tx_hash = self.store_carbon_exchange_root_hash(exchange_info['root_hash'])
            results['carbon_exchange_root'] = tx_hash
            
            # 存储元数据
            metadata_records = []
            for ref in exchange_info['data_references']:
                metadata_records.append({
                    'did': ref['did'],
                    'data_hash': ref['data_hash'],
                    'data_type': ref['data_type'],
                    'timestamp': int(datetime.fromisoformat(ref['timestamp']).timestamp())
                })
            
            tx_hash = self.store_carbon_exchange_metadata(metadata_records)
            results['carbon_exchange_metadata'] = tx_hash
        
        # 存储监管机构数据
        if 'regulator' in chain_tree:
            regulator_info = chain_tree['regulator']
            
            # 存储根哈希
            tx_hash = self.store_regulator_root_hash(regulator_info['root_hash'])
            results['regulator_root'] = tx_hash
            
            # 存储元数据
            metadata_records = []
            for ref in regulator_info['data_references']:
                metadata_records.append({
                    'did': ref['did'],
                    'data_hash': ref['data_hash'],
                    'data_type': ref['data_type'],
                    'timestamp': int(datetime.fromisoformat(ref['timestamp']).timestamp())
                })
            
            tx_hash = self.store_regulator_metadata(metadata_records)
            results['regulator_metadata'] = tx_hash
        
        return results