import json
import hashlib
import time
from ecdsa import SigningKey, VerifyingKey, SECP256k1
import base64
import os
from datetime import datetime

class DataSigner:
    def __init__(self, 
                 file_path=None, 
                 key_file=None,
                 user_registry_file=None):
        # 获取当前文件所在目录的绝对路径
        current_dir = os.path.dirname(os.path.abspath(__file__))
        backend_dir = os.path.dirname(current_dir)  # backend目录
        
        # 设置默认路径
        if file_path is None:
            default_path = "..//DID//file_data//"
            if os.path.exists(default_path):
                self.file_path = default_path
            else:
                self.file_path = os.path.join(backend_dir, "storage", "did", "file_data")
        else:
            self.file_path = file_path
        
        if key_file is None:
            default_key_file = "..//DID//users_key.json"
            if os.path.exists(os.path.dirname(default_key_file)):
                self.key_file = default_key_file
            else:
                self.key_file = os.path.join(backend_dir, "storage", "did", "users_key.json")
        else:
            self.key_file = key_file
        
        if user_registry_file is None:
            default_user_file = "..//DID//users.json"
            if os.path.exists(os.path.dirname(default_user_file)):
                self.user_registry_file = default_user_file
            else:
                self.user_registry_file = os.path.join(backend_dir, "storage", "did", "users.json")
        else:
            self.user_registry_file = user_registry_file
        
        self.signed_data_dir = os.path.join(backend_dir, "storage", "signed_data")
        os.makedirs(self.file_path, exist_ok=True)
        os.makedirs(self.signed_data_dir, exist_ok=True)
    
    def load_user_private_key(self, did, private_key_pem):
        try:
            private_key = SigningKey.from_pem(private_key_pem)
            return private_key
        except Exception as e:
            raise ValueError(f"加载私钥失败 (DID: {did}): {str(e)}")
    
    def calculate_data_hash(self, data):
        return hashlib.sha256(data.encode('utf-8')).hexdigest()
    
    def sign_data(self, raw_data, private_key_pem, did,
                  data_type="carbon_data", timestamp=None, metadata=None):
        if timestamp is None:
            timestamp = datetime.now().isoformat()
        
        if metadata is None:
            metadata = {}
        
        data_hash = self.calculate_data_hash(raw_data)
        private_key = self.load_user_private_key(did, private_key_pem)
        message = f"{data_hash}:{timestamp}:{data_type}".encode('utf-8')
        signature = private_key.sign(message)
        signature_b64 = base64.b64encode(signature).decode('utf-8')
        
        signed_package = {
            "data": raw_data,
            "data_type": data_type,
            "data_hash": data_hash,
            "signature": signature_b64,
            "did": did,
            "timestamp": timestamp,
            "metadata": metadata,
            "version": "1.0"
        }
        
        return signed_package
    
    def save_signed_data(self, signed_package, filename=None):
        if filename is None:
            timestamp = signed_package["timestamp"].replace(":", "-").replace(".", "-")
            did_short = signed_package["did"].replace(":", "_")[-8:]
            data_type = signed_package["data_type"]
            filename = f"{data_type}_{did_short}_{timestamp}.json"
        
        sign_file_path = os.path.join(self.file_path, filename)
        
        with open(sign_file_path, 'w', encoding='utf-8') as f:
            json.dump(signed_package, f, ensure_ascii=False, indent=2)
        
        return sign_file_path
    
    def verify_signature(self, package, public_key_pem, package_file):
        signed_package = None
        if package is None:
            if os.path.exists(package_file):
                with open(package_file, 'r', encoding='utf-8') as file:
                    signed_package = json.load(file)
        else:
            signed_package = package
        
        try:
            public_key = VerifyingKey.from_pem(public_key_pem)
            calculated_hash = self.calculate_data_hash(signed_package["data"])
            
            if calculated_hash != signed_package["data_hash"]:
                return False
            
            message = f"{signed_package['data_hash']}:{signed_package['timestamp']}:{signed_package['data_type']}".encode('utf-8')
            signature = base64.b64decode(signed_package["signature"])
            
            return public_key.verify(signature, message)
        except Exception as e:
            print(f"签名验证失败: {str(e)}")
            return False
    
    def get_user_did_key(self, did_file):
        if os.path.exists(did_file):
            with open(did_file, 'r', encoding='utf-8') as file:
                did_data = json.load(file)
            
            did = did_data.get('id')
            publicKeyPem = None
            verification_methods = did_data.get('verificationMethod', [])
            for method in verification_methods:
                if method.get('type') == 'EcdsaSecp256k1VerificationKey2019':
                    publicKeyPem = method.get('publicKeyPem')
                    break
            
            if os.path.exists(self.key_file):
                with open(self.key_file, 'r', encoding='utf-8') as file:
                    key_data = json.load(file)
                
                for key_pair in key_data:
                    if key_pair.get("public_key_pem") == publicKeyPem:
                        privateKeyPem = key_pair["private_key_pem"]
                        return did, publicKeyPem, privateKeyPem
        
        return None, None, None