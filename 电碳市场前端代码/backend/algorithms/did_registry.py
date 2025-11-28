import os
import json
import hashlib
from ecdsa import SigningKey, SECP256k1
from datetime import datetime
import uuid

class DIDRegistry:
    def __init__(self, 
                 did = None,
                 file_path=None, 
                 user_file=None,
                 key_file=None):
        # 获取当前文件所在目录的绝对路径
        current_dir = os.path.dirname(os.path.abspath(__file__))
        backend_dir = os.path.dirname(current_dir)  # backend目录
        
        # 设置默认路径：相对于backend目录
        if file_path is None:
            default_path = "..//DID//file"
            if os.path.exists(default_path):
                self.file_path = default_path
            else:
                self.file_path = os.path.join(backend_dir, "DID", "file")
        else:
            self.file_path = file_path
        
        if user_file is None:
            default_user_file = "..//DID//users.json"
            if os.path.exists(os.path.dirname(default_user_file)):
                self.user_file = default_user_file
            else:
                self.user_file = os.path.join(backend_dir, "DID", "users.json")
        else:
            self.user_file = user_file
        
        if key_file is None:
            default_key_file = "..//DID//users_key.json"
            if os.path.exists(os.path.dirname(default_key_file)):
                self.key_file = default_key_file
            else:
                self.key_file = os.path.join(backend_dir, "DID", "users_key.json")
        else:
            self.key_file = key_file
        
        self.participant_types = {
            "power_plant": "发电企业",
            "carbon_exchange": "碳交易所", 
            "regulator": "监管机构"
        }
        
        # 确保目录存在
        os.makedirs(self.file_path, exist_ok=True)
        user_file_dir = os.path.dirname(self.user_file)
        if user_file_dir:
            os.makedirs(user_file_dir, exist_ok=True)
        key_file_dir = os.path.dirname(self.key_file)
        if key_file_dir:
            os.makedirs(key_file_dir, exist_ok=True)
    
    def generate_did(self, participant_type, name):
        timestamp = datetime.now().isoformat()
        unique_string = f"{participant_type}:{name}:{timestamp}:{uuid.uuid4()}"
        did_hash = hashlib.sha256(unique_string.encode()).hexdigest()[:32]
        did = f"did:carbon:{participant_type}:{did_hash}"

        self.did = did
        return did
    
    def generate_key_pair(self):
        private_key = SigningKey.generate(curve=SECP256k1)
        public_key = private_key.verifying_key
        
        private_key_hex = private_key.to_string().hex()
        public_key_hex = public_key.to_string().hex()
        private_key_pem = private_key.to_pem().decode('utf-8')
        public_key_pem = public_key.to_pem().decode('utf-8')
        
        key_pair = {
            "private_key_hex": private_key_hex,
            "public_key_hex": public_key_hex,
            "private_key_pem": private_key_pem,
            "public_key_pem": public_key_pem,
            "did": self.did
        }
        
        keys_pair = []
        if os.path.exists(self.key_file):
            with open(self.key_file, 'r', encoding='utf-8') as f:
                keys_pair = json.load(f)
        
        keys_pair.append(key_pair)
        
        with open(self.key_file, 'w', encoding='utf-8') as f:
            json.dump(keys_pair, f, ensure_ascii=False, indent=2)
        
        return private_key_hex, public_key_hex, private_key_pem, public_key_pem
    
    def create_did_document(self, did, public_key_pem, participant_info):
        did_document = {
            "@context": "https://www.w3.org/ns/did/v1",
            "id": did,
            "created": datetime.now().isoformat(),
            "verificationMethod": [{
                "id": f"{did}#keys-1",
                "type": "EcdsaSecp256k1VerificationKey2019",
                "controller": did,
                "publicKeyPem": public_key_pem
            }],
            "authentication": [f"{did}#keys-1"],
            "service": [{
                "id": f"{did}#carbon-service",
                "type": "CarbonTraceService",
                "serviceEndpoint": f"https://api.carbon-trace.com/{did}"
            }],
            "participantInfo": {
                "type": participant_info["type"],
                "chinese_type": self.participant_types[participant_info["type"]],
                "name": participant_info["name"],
                "registration_date": datetime.now().isoformat(),
                "status": "active"
            }
        }
        
        if participant_info["type"] == "power_plant":
            did_document["participantInfo"].update({
                "power_capacity": participant_info.get("power_capacity", ""),
                "location": participant_info.get("location", ""),
                "energy_type": participant_info.get("energy_type", "")
            })
        elif participant_info["type"] == "carbon_exchange":
            did_document["participantInfo"].update({
                "exchange_license": participant_info.get("exchange_license", ""),
                "region": participant_info.get("region", "")
            })
        elif participant_info["type"] == "regulator":
            did_document["participantInfo"].update({
                "jurisdiction": participant_info.get("jurisdiction", ""),
                "regulatory_level": participant_info.get("regulatory_level", "")
            })
        
        return did_document
    
    def save_did_document(self, did_document):
        did = did_document["id"]
        filename = f"{did.replace(':', '_')}.json"
        file_path = os.path.join(self.file_path, filename)
        
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(did_document, f, ensure_ascii=False, indent=2)
        
        return file_path
    
    def save_user_info(self, did_document, private_key_hex):
        user_info = {
            "did": did_document["id"],
            "public_key": did_document["verificationMethod"][0]["publicKeyPem"],
            "participant_type": did_document["participantInfo"]["type"],
            "name": did_document["participantInfo"]["name"],
            "registration_date": did_document["participantInfo"]["registration_date"],
            "status": did_document["participantInfo"]["status"]
        }
        
        users = []
        if os.path.exists(self.user_file):
            with open(self.user_file, 'r', encoding='utf-8') as f:
                users = json.load(f)
        
        users.append(user_info)
        
        with open(self.user_file, 'w', encoding='utf-8') as f:
            json.dump(users, f, ensure_ascii=False, indent=2)
        
        return True
    
    def register_participant(self, participant_info):
        try:
            if participant_info["type"] not in self.participant_types:
                raise ValueError(f"无效的参与方类型。可选类型: {list(self.participant_types.keys())}")
            
            did = self.generate_did(participant_info["type"], participant_info["name"])
            private_key_hex, public_key_hex, private_key_pem, public_key_pem = self.generate_key_pair()
            did_document = self.create_did_document(did, public_key_pem, participant_info)
            did_file_path = self.save_did_document(did_document)
            self.save_user_info(did_document, private_key_hex)
            
            return {
                "success": True,
                "did": did,
                "private_key_hex": private_key_hex,
                "public_key_hex": public_key_hex,
                "private_key_pem": private_key_pem,
                "public_key_pem": public_key_pem,
                "did_document_path": did_file_path,
                "user_info_path": self.user_file,
                "participant_info": did_document["participantInfo"],
                "message": "参与方注册成功"
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e),
                "message": "参与方注册失败"
            }