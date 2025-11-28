from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from algorithms.did_registry import DIDRegistry
from algorithms.did_signer import DataSigner
from algorithms.blockchain import CarbonTraceBlockchain
from algorithms.merkle_tree import ChainMerkleTree
from algorithms.trace_verifier import CarbonTraceVerifier
import shutil
import os
import json
import base64
import hashlib
from datetime import datetime

app = FastAPI(title="电碳市场算法服务")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

CONTRACT_ADDRESS = "0xF4125C9f97527878E2CEaE3058E06Ae8F7e6dC48"
PROVIDER_URL = "http://127.0.0.1:7545"
Blockchain_PRIVATE_KEY = '0xfc24a6e46f003d984a38fb2f605bb826db1903e8ab74f97ead52e0198619d2bf'

# ========== DID注册相关API ==========
class ParticipantInfo(BaseModel):
    type: str  # power_plant, carbon_exchange, regulator
    name: str
    power_capacity: Optional[str] = None
    location: Optional[str] = '浙江省'
    energy_type: Optional[str] = None
    exchange_license: Optional[str] = None
    region: Optional[str] = None
    jurisdiction: Optional[str] = None
    regulatory_level: Optional[str] = None

@app.post("/api/did/register")
async def register_participant(participant_info: ParticipantInfo):
    """注册参与方并生成DID"""
    registry = DIDRegistry()
    result = registry.register_participant(participant_info.dict())
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["error"])
    return result

@app.get("/api/did/list-files")
async def list_did_files():
    """获取DID文件目录下的所有文件列表"""
    registry = DIDRegistry()
    did_dir = registry.file_path
    
    print(did_dir)
    if not os.path.exists(did_dir):
        return {"files": [], "count": 0}
    
    files = [f for f in os.listdir(did_dir) if f.endswith('.json')]
    files.sort()  # 按文件名排序
    
    return {
        "files": files,
        "count": len(files),
        "directory": did_dir
    }

@app.get("/api/did/read-first")
async def read_first_did_file():
    """读取DID文件目录下的第一个文件"""
    registry = DIDRegistry()
    did_dir = registry.file_path
    
    if not os.path.exists(did_dir):
        raise HTTPException(status_code=404, detail="DID文件目录不存在")
    
    files = [f for f in os.listdir(did_dir) if f.endswith('.json')]
    if not files:
        raise HTTPException(status_code=404, detail="DID文件目录中没有找到JSON文件")
    
    # 选择最近修改的文件（按文件修改时间）作为首选
    try:
        files_with_mtime = [(f, os.path.getmtime(os.path.join(did_dir, f))) for f in files]
        files_with_mtime.sort(key=lambda x: x[1], reverse=True)
        first_file = files_with_mtime[0][0]
    except Exception:
        # 回退到按文件名排序的第一个
        files.sort()
        first_file = files[0]
    file_path = os.path.join(did_dir, first_file)
    
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            did_data = json.load(f)
        
        # 提取关键信息
        did = did_data.get('id', '')
        participant_info = did_data.get('participantInfo', {})
        verification_method = did_data.get('verificationMethod', [{}])[0] if did_data.get('verificationMethod') else {}
        public_key_pem = verification_method.get('publicKeyPem', '')
        
        return {
            "success": True,
            "file_path": file_path,
            "file_name": first_file,
            "did": did,
            "public_key_pem": public_key_pem,
            "participant_info": participant_info,
            "created": did_data.get('created', ''),
            "full_data": did_data
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"读取DID文件失败: {str(e)}")


# ========== 申请注册（提交/列表/批准）API ==========
@app.post('/api/did/submit')
async def submit_registration(participant: ParticipantInfo):
    """
    将前端提交的注册信息写入 DID/sign_data 中，作为待审申请
    """
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    sign_dir = os.path.join(root_dir, 'DID', 'sign_data')
    os.makedirs(sign_dir, exist_ok=True)

    # Build request object
    request_obj = {
        'type': participant.type,
        'name': participant.name,
        'power_capacity': participant.power_capacity,
        'location': participant.location,
        'energy_type': participant.energy_type,
        'exchange_license': participant.exchange_license,
        'region': participant.region,
        'jurisdiction': participant.jurisdiction,
        'regulatory_level': participant.regulatory_level,
        'submitted_at': datetime.utcnow().isoformat(),
        'status': 'pending'
    }

    # sanitize filename
    import uuid as _uuid
    fname = f"{participant.type}_{participant.name}_{_uuid.uuid4().hex}.json"
    safe_fname = fname.replace(' ', '_')
    fpath = os.path.join(sign_dir, safe_fname)
    try:
        with open(fpath, 'w', encoding='utf-8') as f:
            json.dump(request_obj, f, ensure_ascii=False, indent=2)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'写入申请文件失败: {e}')

    return { 'success': True, 'file_name': safe_fname, 'file_path': fpath }


@app.get('/api/did/requests')
async def list_registration_requests():
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    sign_dir = os.path.join(root_dir, 'DID', 'sign_data')
    if not os.path.exists(sign_dir):
        return {'success': True, 'requests': []}

    requests = []
    for fname in os.listdir(sign_dir):
        if not fname.endswith('.json'):
            continue
        fpath = os.path.join(sign_dir, fname)
        try:
            with open(fpath, 'r', encoding='utf-8') as f:
                content = json.load(f)
                requests.append({ 'file_name': fname, 'content': content })
        except Exception:
            requests.append({ 'file_name': fname, 'content': None })

    return { 'success': True, 'requests': requests }


@app.get('/api/did/users')
async def list_registered_users():
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    users_file = os.path.join(root_dir, 'DID', 'users.json')
    users = []
    if not os.path.exists(users_file):
        return {'success': True, 'users': []}
    try:
        with open(users_file, 'r', encoding='utf-8') as f:
            users = json.load(f)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'读取 users.json 失败: {e}')
    return {'success': True, 'users': users }


@app.get('/api/did/user')
async def get_user_by_did(did: str):
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    users_file = os.path.join(root_dir, 'DID', 'users.json')
    if not os.path.exists(users_file):
        raise HTTPException(status_code=404, detail='未找到 users.json')
    try:
        with open(users_file, 'r', encoding='utf-8') as f:
            users = json.load(f)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'读取 users.json 失败: {e}')
    for u in users:
        if u.get('did') == did:
            return { 'success': True, 'user': u }
    raise HTTPException(status_code=404, detail='未找到对应用户')


@app.post('/api/did/approve')
async def approve_registration(file_name: str = Form(...)):
    """
    审批申请：读取 DID/sign_data/<file_name>，调用 DIDRegistry 生成 DID/key，并写入 users.json、users_key.json，生成 DID 文件并删除申请文件
    """
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    sign_dir = os.path.join(root_dir, 'DID', 'sign_data')
    fpath = os.path.join(sign_dir, file_name)
    if not os.path.exists(fpath):
        raise HTTPException(status_code=404, detail='申请文件未找到')

    try:
        with open(fpath, 'r', encoding='utf-8') as f:
            content = json.load(f)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'读取申请文件失败: {e}')

    # Build participant info
    participant_info = { 'type': content.get('type'), 'name': content.get('name') }
    # Copy optional fields
    for k in ['power_capacity', 'location', 'energy_type', 'exchange_license', 'region', 'jurisdiction', 'regulatory_level']:
        if content.get(k) is not None:
            participant_info[k] = content.get(k)

    registry = DIDRegistry()
    res = registry.register_participant(participant_info)
    if not res.get('success'):
        raise HTTPException(status_code=500, detail=res.get('error') or '注册失败')

    # 删除申请文件
    try:
        os.remove(fpath)
    except Exception:
        pass

    # 返回 DID 和公钥信息以在前端展示
    return { 'success': True, 'did': res.get('did'), 'public_key_pem': res.get('public_key_pem'), 'private_key_pem': res.get('private_key_pem'), 'user_info': res.get('participant_info') }


# ========== 数据签名相关API ==========
class SignDataRequest(BaseModel):
    raw_data: str
    did_file: str
    data_type: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None

@app.post("/api/sign/data")
async def sign_data(request: SignDataRequest):
    """对数据进行数字签名"""
    signer = DataSigner()
    did, public_key_pem, private_key_pem = signer.get_user_did_key(request.did_file)
    
    if did is None:
        raise HTTPException(status_code=404, detail="DID文件未找到或密钥不匹配")
    
    # 优先使用请求中的 data_type；若未提供，则根据 DID 从文件中解析类型（如 did:carbon:power_plant:... -> power plant）
    data_type = request.data_type
    try:
        if not data_type and did:
            did_parts = did.split(":")
            if len(did_parts) >= 3:
                data_type_raw = did_parts[2]
                data_type = data_type_raw.replace('_', ' ')
    except Exception:
        pass
    if not data_type:
        data_type = request.raw_data.split(',')[0] if ',' in request.raw_data else "carbon_data"
    
    signed_package = signer.sign_data(
        request.raw_data,
        private_key_pem,
        did,
        data_type=data_type,
        metadata=request.metadata or {}
    )
    
    file_path = signer.save_signed_data(signed_package)
    
    return {
        "success": True,
        "signed_package": signed_package,
        "file_path": file_path
    }


class SignByDidRequest(BaseModel):
    raw_data: str
    did: str
    data_type: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None


@app.post('/api/sign/data-by-did')
async def sign_data_by_did(request: SignByDidRequest):
    """
    根据 DID 在 users_key.json 中找到私钥并对 raw_data 进行签名，将签名文件保存到 DID/file_data 目录，返回签名包和文件路径
    """
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    users_key_file = os.path.join(root_dir, 'DID', 'users_key.json')

    if not request.did:
        raise HTTPException(status_code=400, detail='未提供 DID')
    try:
        if not os.path.exists(users_key_file):
            raise HTTPException(status_code=500, detail='未找到 users_key.json')
        with open(users_key_file, 'r', encoding='utf-8') as f:
            keys = json.load(f)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'读取 users_key.json 失败: {e}')

    key_entry = next((k for k in keys if k.get('did') == request.did), None)
    if not key_entry:
        raise HTTPException(status_code=404, detail='未找到 DID 对应的密钥')

    private_key_pem = key_entry.get('private_key_pem') or key_entry.get('private_key_hex')
    if not private_key_pem:
        raise HTTPException(status_code=500, detail='DID 对应的条目缺少私钥字段')

    signer = DataSigner()
    # Determine data_type from provided request.data_type or DID if missing
    data_type = request.data_type
    try:
        if not data_type and request.did:
            did_parts = request.did.split(":")
            if len(did_parts) >= 3:
                data_type = did_parts[2].replace('_', ' ')
    except Exception:
        pass
    if not data_type:
        data_type = 'carbon_data'

    try:
        signed_package = signer.sign_data(request.raw_data, private_key_pem, request.did, data_type=data_type, metadata=request.metadata or {})
        file_path = signer.save_signed_data(signed_package)
        return { 'success': True, 'signed_package': signed_package, 'file_path': file_path }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'签名或保存失败: {e}')

class VerifySignatureRequest(BaseModel):
    package: Optional[Dict[str, Any]] = None
    package_file: Optional[str] = None
    public_key_pem: str

@app.post("/api/sign/verify")
async def verify_signature(request: VerifySignatureRequest):
    """验证数据签名"""
    signer = DataSigner()
    result = signer.verify_signature(request.package, request.public_key_pem, request.package_file)
    return {"valid": result}

# ========== Merkle树相关API ==========
@app.post("/api/merkle/build")
async def build_merkle_tree():
    """构建链式Merkle树"""
    merkle_builder = ChainMerkleTree()
    signed_data_list = merkle_builder.load_signed_data()
    chain_tree = merkle_builder.build_chain_merkle_tree(signed_data_list)
    file_path = merkle_builder.save_merkle_tree(chain_tree)
    
    return {
        "success": True,
        "chain_tree": chain_tree,
        "file_path": file_path
    }


@app.post("/api/merkle/build-and-upload")
async def build_and_upload_merkle_to_chain(
    tx_private_key: Optional[str] = Form(None),
    contract_address: str = Form(CONTRACT_ADDRESS),
    provider_url: str = Form(PROVIDER_URL)
):
    """
    构建Merkle树并将根哈希及元数据上链，完成后将签名文件移动到 file_data_onBlock
    """
    merkle_builder = ChainMerkleTree()
    signed_data_list = merkle_builder.load_signed_data()
    if not signed_data_list:
        raise HTTPException(status_code=400, detail="未找到要上链的签名数据")

    chain_tree = merkle_builder.build_chain_merkle_tree(signed_data_list)
    merkle_file_path = merkle_builder.save_merkle_tree(chain_tree)

    # 链上写入
    tx_key = tx_private_key or Blockchain_PRIVATE_KEY
    if not tx_key:
        raise HTTPException(status_code=400, detail="未提供交易签名私钥")

    try:
        blockchain = CarbonTraceBlockchain(contract_address, provider_url)
        blockchain.set_account(tx_key)
        upload_results = blockchain.store_complete_chain_data(chain_tree)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"链上存储失败: {e}") from e

    # 将已上链文件移动到 file_data_onBlock
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    src_dir = os.path.join(root_dir, "DID", "file_data")
    dst_dir = os.path.join(root_dir, "DID", "file_data_onBlock")
    os.makedirs(dst_dir, exist_ok=True)

    moved_files = []
    for level in ["power_plant", "carbon_exchange", "regulator"]:
        level_info = chain_tree.get(level, {})
        for ref in level_info.get('data_references', []):
            target_did = ref.get('did')
            target_hash = ref.get('data_hash')
            # 找到对应文件并移动
            for fname in os.listdir(src_dir):
                if not fname.endswith('.json'):
                    continue
                fpath = os.path.join(src_dir, fname)
                try:
                    with open(fpath, 'r', encoding='utf-8') as f:
                        pkg = json.load(f)
                        if pkg.get('did') == target_did and pkg.get('data_hash') == target_hash:
                            # 移动
                            dst_path = os.path.join(dst_dir, fname)
                            shutil.move(fpath, dst_path)
                            moved_files.append(fname)
                            break
                except Exception:
                    continue

    return {
        "success": True,
        "merkle_file": merkle_file_path,
        "chain_tree": chain_tree,
        # chain_tree uses final_root_hash as key
        "final_root": chain_tree.get('final_root') or chain_tree.get('final_root_hash'),
        "upload_results": upload_results,
        "moved_files": moved_files
    }


@app.get("/api/signed/list")
async def list_signed_files(dir: str = "file_data"):
    """返回文件夹中所有签名数据的列表"""
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    if dir == 'file_data_onBlock':
        target_dir = os.path.join(root_dir, 'DID', 'file_data_onBlock')
    else:
        target_dir = os.path.join(root_dir, 'DID', 'file_data')

    files = []
    if os.path.exists(target_dir):
        for fname in os.listdir(target_dir):
            if not fname.endswith('.json'):
                continue
            fpath = os.path.join(target_dir, fname)
            try:
                with open(fpath, 'r', encoding='utf-8') as f:
                    pkg = json.load(f)
                    files.append({
                        'file_name': fname,
                        'file_path': fpath,
                        'did': pkg.get('did'),
                        'data_hash': pkg.get('data_hash'),
                        'data_type': pkg.get('data_type'),
                        'timestamp': pkg.get('timestamp'),
                        'signature': pkg.get('signature'),
                        'data': pkg.get('data')
                    })
            except Exception:
                files.append({ 'file_name': fname, 'file_path': fpath, 'did': None })

    return { 'success': True, 'files': files }


@app.post("/api/signed/verify")
async def verify_signed_file(file_name: str = Form(...), dir: str = Form("file_data")):
    """验证签名文件的签名，后端读取users_key.json找到对应公钥进行验证"""
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    if dir == 'file_data_onBlock':
        target_dir = os.path.join(root_dir, 'DID', 'file_data_onBlock')
    else:
        target_dir = os.path.join(root_dir, 'DID', 'file_data')
    fpath = os.path.join(target_dir, file_name)
    if not os.path.exists(fpath):
        raise HTTPException(status_code=404, detail='文件未找到')

    try:
        with open(fpath, 'r', encoding='utf-8') as f:
            pkg = json.load(f)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f'读取文件失败: {e}') from e

    did = pkg.get('did')

    # 读取 users_key.json 获得 public_key_pem
    users_key_file = os.path.join(root_dir, 'DID', 'users_key.json')
    public_key_pem = None
    try:
        with open(users_key_file, 'r', encoding='utf-8') as f:
            keys = json.load(f)
            for ent in keys:
                if ent.get('did') == did:
                    public_key_pem = ent.get('public_key_pem')
                    break
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'读取 users_key.json 失败: {e}') from e

    if not public_key_pem:
        raise HTTPException(status_code=404, detail='未找到对应 DID 的公钥用于验证')

    signer = DataSigner()
    valid = signer.verify_signature(pkg, public_key_pem, None)
    return {'success': True, 'file_name': file_name, 'did': did, 'valid': valid, 'public_key_pem': public_key_pem}


@app.post("/api/signed/verify-onchain")
async def verify_signed_file_onchain(file_name: str = Form(...), dir: str = Form("file_data_onBlock"), contract_address: str = Form(CONTRACT_ADDRESS), provider_url: str = Form(PROVIDER_URL)):
    """验证签名文件的链上可追溯性"""
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    if dir == 'file_data_onBlock':
        target_dir = os.path.join(root_dir, 'DID', 'file_data_onBlock')
    else:
        target_dir = os.path.join(root_dir, 'DID', 'file_data')
    fpath = os.path.join(target_dir, file_name)
    if not os.path.exists(fpath):
        raise HTTPException(status_code=404, detail='文件未找到')

    try:
        with open(fpath, 'r', encoding='utf-8') as f:
            pkg = json.load(f)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f'读取文件失败: {e}') from e

    did = pkg.get('did')
    raw_data = pkg.get('data')

    try:
        verifier = CarbonTraceVerifier(contract_address, provider_url)
        result = verifier.verify_data_traceability(raw_data, did)
        return { 'success': True, 'file_name': file_name, 'did': did, 'trace_result': result }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'链上验证失败: {e}') from e

class ChainProofRequest(BaseModel):
    data_hash: str
    target_level: str  # power_plant, carbon_exchange, regulator
    merkle_tree_file: str

@app.post("/api/merkle/proof")
async def generate_chain_proof(request: ChainProofRequest):
    """生成链式Merkle证明"""
    import json
    with open(request.merkle_tree_file, 'r', encoding='utf-8') as f:
        chain_tree = json.load(f)
    
    merkle_builder = ChainMerkleTree()
    chain_proof = merkle_builder.generate_chain_proof(
        chain_tree,
        request.data_hash,
        request.target_level
    )
    
    return chain_proof

# ========== 数据溯源相关API ==========
class TraceRequest(BaseModel):
    # Accept flexible raw_data (string, dict, list) to avoid 422 when frontend sends a JSON object
    raw_data: Any
    user_did: str
    # contract_address is optional now; backend will fall back to CONTRACT_ADDRESS if none provided
    contract_address: Optional[str] = None
    provider_url: Optional[str] = None

@app.post("/api/trace/verify")
async def verify_traceability(request: TraceRequest):
    """验证数据可追溯性"""
    # 使用请求中的合约地址；如果未提供则回退为服务器全局 CONTRACT_ADDRESS
    contract_addr = request.contract_address or CONTRACT_ADDRESS
    provider_url = request.provider_url or PROVIDER_URL
    verifier = CarbonTraceVerifier(contract_addr, provider_url)
    # Convert raw_data to string if it's an object/list to match the verifier expectations
    raw_input = request.raw_data
    if not isinstance(raw_input, str):
        try:
            raw_input = json.dumps(raw_input, ensure_ascii=False)
        except Exception:
            raw_input = str(raw_input)
    result = verifier.verify_data_traceability(raw_input, request.user_did)
    return result

@app.get("/api/health")
async def health_check():
    return {"status": "healthy"}


@app.get("/api/blockchain/decrypt-metadata")
async def decrypt_metadata_from_chain(contract_address: str = CONTRACT_ADDRESS, provider_url: str = PROVIDER_URL):
    """
    读取 DID 列表（metadata_user.json），根据每个 DID 从区块链读取密文数据，
    根据 DID 查询 users_key.json 中对应的私钥并解密密文，返回解密后的 requirements 和 predictions。
    """
    # 构建文件路径
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    metadata_file = os.path.join(root_dir, "DID", "metadata_user.json")
    users_key_file = os.path.join(root_dir, "DID", "users_key.json")

    dids = []
    try:
        if not os.path.exists(metadata_file):
            return {"success": True, "records": []}
        with open(metadata_file, 'r', encoding='utf-8') as f:
            dids = json.load(f)
            if not isinstance(dids, list):
                dids = []
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"读取 metadata 文件失败: {e}")

    # 载入 users_key
    try:
        if not os.path.exists(users_key_file):
            raise HTTPException(status_code=500, detail="未找到 users_key.json 文件")
        with open(users_key_file, 'r', encoding='utf-8') as f:
            users_keys = json.load(f)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"读取 users_key 文件失败: {e}")

    blockchain = CarbonTraceBlockchain(contract_address, provider_url)
    results = []
    for did in dids:
        try:
            record = blockchain.get_encrypted_file_data(did)
            if not record or not record.get('encrypted_data'):
                results.append({"did": did, "error": "未从区块链读取到密文"})
                continue

            cipher_b64 = record.get('encrypted_data')
            # 找到与 DID 对应的私钥
            key_entry = next((k for k in users_keys if k.get('did') == did), None)
            if not key_entry:
                results.append({"did": did, "error": "未在 users_key.json 找到对应私钥"})
                continue

            private_key_pem = key_entry.get('private_key_pem') or key_entry.get('private_key_hex')
            if not private_key_pem:
                results.append({"did": did, "error": "私钥文件条目缺失私钥字段"})
                continue

            try:
                plaintext_bytes = _xor_decrypt_payload(cipher_b64, private_key_pem)
                plaintext_text = plaintext_bytes.decode('utf-8')
                payload = json.loads(plaintext_text)
                requirements = payload.get('requirements')
                predictions = payload.get('predictions')
                results.append({"did": did, "requirements": requirements, "predictions": predictions})
            except Exception as e:
                results.append({"did": did, "error": f"解密或解析失败: {e}"})
        except Exception as e:
            results.append({"did": did, "error": f"从链读取密文失败: {e}"})

    return {"success": True, "records": results}


def _xor_encrypt_payload(data: bytes, secret: str) -> str:
    """
    使用简单的按位异或与SHA-256派生的密钥对数据进行对称加密。
    返回Base64编码后的密文字符串。
    """
    if not secret:
        raise ValueError("加密密钥不能为空")
    key = hashlib.sha256(secret.encode("utf-8")).digest()
    encrypted = bytes(b ^ key[i % len(key)] for i, b in enumerate(data))
    return base64.b64encode(encrypted).decode("utf-8")


def _xor_decrypt_payload(cipher_b64: str, secret: str) -> bytes:
    """
    使用与 _xor_encrypt_payload 相同的算法解密：
    - base64 解码输入
    - 使用 SHA-256(secret) 生成 key
    - 按字节异或
    返回解密后的 bytes
    """
    if not secret:
        raise ValueError("解密密钥不能为空")
    try:
        cipher_bytes = base64.b64decode(cipher_b64)
    except Exception as e:
        raise ValueError(f"无效的密文（非Base64格式）: {e}") from e

    key = hashlib.sha256(secret.encode("utf-8")).digest()
    decrypted = bytes(b ^ key[i % len(key)] for i, b in enumerate(cipher_bytes))
    return decrypted


def _preview_json_content(data: Any, max_items: int = 5):
    """
    生成简短的JSON预览，方便前端展示。
    """
    if isinstance(data, dict):
        preview = {}
        for idx, (k, v) in enumerate(data.items()):
            preview[k] = v
            if idx + 1 >= max_items:
                break
        return preview
    if isinstance(data, list):
        return data[:max_items]
    return data


@app.post("/api/blockchain/encrypt-upload")
async def encrypt_and_upload_to_blockchain(
    file: UploadFile = File(...),
    did: str = Form(...),
    contract_address: str = Form(CONTRACT_ADDRESS),
    provider_url: str = Form(PROVIDER_URL),
    private_key: Optional[str] = Form(None),
    data_type: str = Form("encrypted_file")
):
    """
    接收JSON文件，进行加密后写入区块链。
    """
    if not file.filename.lower().endswith(".json"):
        raise HTTPException(status_code=400, detail="仅支持JSON文件")

    raw_bytes = await file.read()

    try:
        decoded_text = raw_bytes.decode("utf-8")
        json_payload = json.loads(decoded_text)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"文件内容必须是合法JSON: {exc}") from exc

    # === 从 users_key.json 中读取 DID 对应的 key，用于加密 ===
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    users_key_file = os.path.join(root_dir, "DID", "users_key.json")

    encryption_secret = None
    try:
        if os.path.exists(users_key_file):
            with open(users_key_file, 'r', encoding='utf-8') as f:
                ks = json.load(f)
                # ks 应为 list
                if isinstance(ks, list):
                    for entry in ks:
                        if entry.get('did') == did:
                            encryption_secret = entry.get('private_key_pem') or entry.get('private_key_hex')
                            break
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"读取 users_key.json 失败: {e}") from e

    # 优先使用 DID 对应的私钥（用于对称派生），否则回退到请求中的 private_key 或后端全局私钥
    try:
        used_secret = encryption_secret or private_key or Blockchain_PRIVATE_KEY
        if not used_secret:
            raise ValueError("加密密钥未提供，无法加密文件")
        cipher_text = _xor_encrypt_payload(raw_bytes, used_secret)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    data_hash = hashlib.sha256(raw_bytes).hexdigest()
    blockchain = None
    transaction_hash = ""

    # 动态提取data_type
    try:
        did_parts = did.split(':')
        if len(did_parts) < 4:
            raise ValueError("DID格式无效，至少需要包含4个部分（如did:carbon:type:id）")
        # 提取第二个冒号到第三个冒号之间的内容（索引2）
        data_type_raw = did_parts[2]
        # 将下划线替换为空格
        data_type = data_type_raw.replace('_', ' ')
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"DID解析失败: {exc}") from exc

    try:
        blockchain = CarbonTraceBlockchain(contract_address, provider_url)
        # 交易签名私钥（用于设置链账户）需要是以太坊私钥（hex形式），优先使用 form 中提供的 private_key，否则后端全局私钥
        tx_private_key = private_key or Blockchain_PRIVATE_KEY
        if not tx_private_key:
            raise ValueError("链上交易私钥未提供，无法设置账户")
        blockchain.set_account(tx_private_key)
        transaction_hash = blockchain.store_encrypted_file_data(
            did,
            cipher_text,
            data_type
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"区块链写入失败: {exc}") from exc

    chain_timestamp = datetime.utcnow().isoformat()

    file_path = "..\\DID\\metadata_user.json"
    
    # 读取现有数据
    try:
        if os.path.exists(file_path):
            with open(file_path, 'r', encoding='utf-8') as f:
                try:
                    data = json.load(f)
                    # 确保数据是列表类型
                    if not isinstance(data, list):
                        data = []
                except json.JSONDecodeError:
                    # 文件格式错误，重置为空列表
                    data = []
        else:
            # 文件不存在，初始化为空列表
            data = []
    except Exception as e:
        print(f"读取文件时发生错误: {e}")
        return None
    
    # 检查did是否已存在
    if did in data:
        print(f"did '{did}' 已存在，不重复添加")
    else:
        # 添加新的did
        data.append(did)
    
    # 写入文件
    try:
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=4)
        print(f"did '{did}' 已成功添加到 {file_path}")
    except Exception as e:
        print(f"写入文件时发生错误: {e}")

    return {
        "success": True,
        "did": did,
        "cipher_text": cipher_text,
        "transaction_hash": transaction_hash,
        "chain_timestamp": chain_timestamp,
        "file_name": file.filename,
        "data_type": data_type or "encrypted_file",
        "data_hash": data_hash,
        "data_preview": _preview_json_content(json_payload)
    }