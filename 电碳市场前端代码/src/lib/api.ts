const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// DID注册
export interface ParticipantInfo {
  type: 'power_plant' | 'carbon_exchange' | 'regulator';
  name: string;
  power_capacity?: string;
  location?: string;
  energy_type?: string;
  exchange_license?: string;
  region?: string;
  jurisdiction?: string;
  regulatory_level?: string;
}

export interface DIDRegisterResponse {
  success: boolean;
  did: string;
  private_key_hex: string;
  public_key_hex: string;
  private_key_pem: string;
  public_key_pem: string;
  did_document_path: string;
  participant_info: any;
}

export async function registerParticipant(info: ParticipantInfo): Promise<DIDRegisterResponse> {
  const response = await fetch(`${API_BASE_URL}/api/did/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(info),
  });
  if (!response.ok) throw new Error(`注册失败: ${response.statusText}`);
  return response.json();
}

// 数据签名
export interface SignDataRequest {
  raw_data: string;
  did_file: string;
  data_type?: string;
  metadata?: Record<string, any>;
}

export interface SignDataResponse {
  success: boolean;
  signed_package: any;
  file_path: string;
}

export async function signData(request: SignDataRequest): Promise<SignDataResponse> {
  const response = await fetch(`${API_BASE_URL}/api/sign/data`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!response.ok) throw new Error(`签名失败: ${response.statusText}`);
  return response.json();
}

// 验证签名
export interface VerifySignatureRequest {
  package?: any;
  package_file?: string;
  public_key_pem: string;
}

export async function verifySignature(request: VerifySignatureRequest): Promise<{ valid: boolean }> {
  const response = await fetch(`${API_BASE_URL}/api/sign/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!response.ok) throw new Error(`验证失败: ${response.statusText}`);
  return response.json();
}

// 构建Merkle树
export async function buildMerkleTree(): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/merkle/build`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error(`构建失败: ${response.statusText}`);
  return response.json();
}

// 数据溯源
export interface TraceRequest {
  raw_data: string;
  user_did: string;
  contract_address?: string;
  provider_url?: string;
}

export async function verifyTraceability(request: TraceRequest): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/trace/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!response.ok) throw new Error(`溯源失败: ${response.statusText}`);
  return response.json();
}

// 数据上链加密
export interface ChainUploadParams {
  file: File;
  did: string;
  contractAddress: string;
  privateKey: string;
  dataType?: string;
  providerUrl?: string;
  publicKeyPem?: string;
  fileContent?: string;
}

export interface ChainUploadResponse {
  success: boolean;
  did: string;
  cipher_text: string;
  transaction_hash: string;
  chain_timestamp: string;
  file_name: string;
  data_type: string;
  data_hash: string;
  data_preview: unknown;
}

export async function encryptAndUploadToChain(params: ChainUploadParams): Promise<ChainUploadResponse> {
  const formData = new FormData();
  formData.append('file', params.file);
  formData.append('did', params.did);
  if (params.publicKeyPem) {
    formData.append('public_key_pem', params.publicKeyPem);
  }
  if (params.fileContent) {
    formData.append('file_content', params.fileContent);
  }

  // 区块链相关字段（与后端 form 字段保持一致）
  if (params.contractAddress) {
    formData.append('contract_address', params.contractAddress);
  }
  if (params.privateKey) {
    formData.append('private_key', params.privateKey);
  }
  if (params.dataType) {
    formData.append('data_type', params.dataType);
  }
  if (params.providerUrl) {
    formData.append('provider_url', params.providerUrl);
  }

  const response = await fetch(`${API_BASE_URL}/api/blockchain/encrypt-upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `上链失败: ${response.statusText}`);
  }

  return response.json();
}

// 读取DID文件
export interface DIDFileInfo {
  success: boolean;
  file_path: string;
  file_name: string;
  did: string;
  public_key_pem: string;
  participant_info: {
    type: string;
    chinese_type: string;
    name: string;
    registration_date: string;
    status: string;
    [key: string]: any;
  };
  created: string;
  full_data: any;
}

export async function readFirstDIDFile(): Promise<DIDFileInfo> {
  const response = await fetch(`${API_BASE_URL}/api/did/read-first`, {
    method: 'GET',
  });
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('未找到DID文件');
    }
    throw new Error(`读取DID文件失败: ${response.statusText}`);
  }
  return response.json();
}

export async function listDIDFiles(): Promise<{ files: string[]; count: number; directory: string }> {
  const response = await fetch(`${API_BASE_URL}/api/did/list-files`, {
    method: 'GET',
  });
  if (!response.ok) throw new Error(`获取DID文件列表失败: ${response.statusText}`);
  return response.json();
}

// 从区块链下载并解密metadata（基于后台保存的 metadata_user.json）
export interface DecryptedRecord {
  did: string;
  requirements?: number[];
  predictions?: number[];
  error?: string;
}

export async function decryptMetadataFromChain(contractAddress?: string, providerUrl?: string): Promise<{ success: boolean; records: DecryptedRecord[] }> {
  const url = new URL(`${API_BASE_URL}/api/blockchain/decrypt-metadata`);
  if (contractAddress) url.searchParams.set('contract_address', contractAddress);
  if (providerUrl) url.searchParams.set('provider_url', providerUrl);

  const response = await fetch(url.toString(), { method: 'GET' });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || `下载解密失败: ${response.statusText}`);
  }

  return response.json();
}

// 列出签名文件（file_data 或 file_data_onBlock）
export async function listSignedFiles(dir: 'file_data' | 'file_data_onBlock' = 'file_data') {
  const response = await fetch(`${API_BASE_URL}/api/signed/list?dir=${dir}`, { method: 'GET' });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || `获取签名文件列表失败: ${response.statusText}`);
  }
  return response.json();
}

// 验证签名（后端从 users_key.json 找公钥进行验证）
export async function verifySignedFile(fileName: string, dir: 'file_data' | 'file_data_onBlock' = 'file_data') {
  const body = new FormData();
  body.append('file_name', fileName);
  body.append('dir', dir);
  const response = await fetch(`${API_BASE_URL}/api/signed/verify`, { method: 'POST', body });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || `验证失败: ${response.statusText}`);
  }
  return response.json();
}

// 链上验证（CarbonTraceVerifier）
export async function verifySignedFileOnChain(fileName: string, dir: 'file_data' | 'file_data_onBlock' = 'file_data_onBlock', contractAddress?: string, providerUrl?: string) {
  const body = new FormData();
  body.append('file_name', fileName);
  body.append('dir', dir);
  if (contractAddress) body.append('contract_address', contractAddress);
  if (providerUrl) body.append('provider_url', providerUrl);
  const response = await fetch(`${API_BASE_URL}/api/signed/verify-onchain`, { method: 'POST', body });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || `链上验证失败: ${response.statusText}`);
  }
  return response.json();
}

// 构建Merkle并上链
export async function buildAndUploadMerkleToChain(txPrivateKey?: string, contractAddress?: string, providerUrl?: string) {
  const body = new FormData();
  if (txPrivateKey) body.append('tx_private_key', txPrivateKey);
  if (contractAddress) body.append('contract_address', contractAddress);
  if (providerUrl) body.append('provider_url', providerUrl);
  const response = await fetch(`${API_BASE_URL}/api/merkle/build-and-upload`, { method: 'POST', body });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || `构建并上链失败: ${response.statusText}`);
  }
  return response.json();
}

// 应用 / 申请注册 API（提交申请、列出申请、批准申请、列出已注册用户）
export async function submitRegistration(info: ParticipantInfo) {
  const response = await fetch(`${API_BASE_URL}/api/did/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(info)
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || `提交注册申请失败: ${response.statusText}`);
  }
  return response.json();
}

export async function listRegistrationRequests() {
  const response = await fetch(`${API_BASE_URL}/api/did/requests`, { method: 'GET' });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || `获取申请列表失败: ${response.statusText}`);
  }
  return response.json();
}

export async function approveRegistration(fileName: string) {
  const form = new FormData();
  form.append('file_name', fileName);
  const response = await fetch(`${API_BASE_URL}/api/did/approve`, { method: 'POST', body: form });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || `审批失败: ${response.statusText}`);
  }
  return response.json();
}

export async function listRegisteredUsers() {
  const response = await fetch(`${API_BASE_URL}/api/did/users`, { method: 'GET' });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || `获取注册用户失败: ${response.statusText}`);
  }
  return response.json();
}

export async function getUserByDID(did: string) {
  const url = new URL(`${API_BASE_URL}/api/did/user`);
  url.searchParams.set('did', did);
  const response = await fetch(url.toString(), { method: 'GET' });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || `获取用户失败: ${response.statusText}`);
  }
  return response.json();
}

export async function signDataByDid(rawData: string, did: string, dataType?: string, metadata?: Record<string, any>) {
  const response = await fetch(`${API_BASE_URL}/api/sign/data-by-did`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw_data: rawData, did, data_type: dataType, metadata })
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || `签名失败: ${response.statusText}`);
  }
  return response.json();
}