import React, { useState, useCallback, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { readFirstDIDFile, DIDFileInfo, encryptAndUploadToChain, ChainUploadResponse, signDataByDid } from '@/lib/api';

// 类型定义
type UserType = 'power-plant' | 'carbon-exchange' | 'regulatory-office';

interface UserInfo {
  name: string;
  did: string;
  publicKey: string;
  didFilePath: string;
  additionalFields: Record<string, string>;
}

interface UploadResult {
  filePath: string;
  dataHash: string;
  signature: string;
  timestamp: string;
  signaturePath: string;
}

type ChainResult = ChainUploadResponse;

// 模拟数据
const userData: Record<UserType, UserInfo> = {
  'power-plant': {
    name: '华北风力发电厂',
    did: 'did:example:power001',
    publicKey: '0x7d5a9f3b8c1e4a6d9f2c7b8e5a3d6f9c1e4a7b8d',
    didFilePath: '/storage/did/did:example:power001.json',
    additionalFields: {
      '发电产量': '120 MW',
      '发电方式': '风力发电'
    }
  },
  'carbon-exchange': {
    name: '国家碳交易中心',
    did: 'did:example:carbon001',
    publicKey: '0x3b7d9a5f1c8e4a2d6b9f7c5e1a3d8f4b6c9e2a7',
    didFilePath: '/storage/did/did:example:carbon001.json',
    additionalFields: {
      '交易所编号': 'CTX001',
      '管辖范围': '全国'
    }
  },
  'regulatory-office': {
    name: '国家能源监管局',
    did: 'did:example:reg001',
    publicKey: '0x8d5a9f3b7c1e4a6d2b9f7c5e1a3d8f4b6c9e2a7',
    didFilePath: '/storage/did/did:example:reg001.json',
    additionalFields: {
      '管辖范围': '全国',
      '等级': '全国'
    }
  }
};

export default function Sign() {
  const [activePage, setActivePage] = useState<'info' | 'upload' | 'chain'>('info');
  const [userType, setUserType] = useState<UserType>('power-plant');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [chainFile, setChainFile] = useState<File | null>(null);
  const [signedResult, setSignedResult] = useState<any | null>(null);
  const [chainResult, setChainResult] = useState<ChainResult | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [blockchainStatus, setBlockchainStatus] = useState<'idle' | 'pending' | 'success'>('idle');
  const [chainFileContent, setChainFileContent] = useState<string>('');
  const [chainPreview, setChainPreview] = useState<any>(null);
  const [chainError, setChainError] = useState<string | null>(null);
  const [contractAddress, setContractAddress] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [providerUrl, setProviderUrl] = useState('http://127.0.0.1:7545');
  const [dataType, setDataType] = useState('encrypted_file');
  
  // DID文件信息状态
  const [didFileInfo, setDidFileInfo] = useState<DIDFileInfo | null>(null);
  const [isLoadingDID, setIsLoadingDID] = useState(false);
  const [didError, setDidError] = useState<string | null>(null);
  const resolvedDid = didFileInfo?.did || userData[userType].did;
  const resolvedPublicKey = didFileInfo?.public_key_pem || userData[userType].publicKey;

  // 处理链上文件读取
  const processChainFile = useCallback(async (file: File | null) => {
    if (!file) {
      setChainFileContent('');
      setChainPreview(null);
      return;
    }
    setChainError(null);
    try {
      const text = await file.text();
      const trimmed = text.trim();
      if (!trimmed) {
        throw new Error('文件内容为空');
      }
      const parsed = JSON.parse(trimmed);
      setChainFileContent(trimmed);
      setChainPreview(parsed);
    } catch (error: any) {
      console.error('读取JSON文件失败:', error);
      setChainFileContent('');
      setChainPreview(null);
      setChainError(error?.message || '读取JSON文件失败，请确认格式正确');
    }
  }, []);

  // 页面切换处理
  const handlePageChange = useCallback((page: 'info' | 'upload' | 'chain') => {
    setActivePage(page);
  }, []);

  // 文件选择处理
  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>, type: 'upload' | 'chain') => {
    const file = event.target.files?.[0] || null;
    if (type === 'upload') {
      setSelectedFile(file);
    } else {
      setChainFile(file);
      setChainResult(null);
      setBlockchainStatus('idle');
      processChainFile(file);
    }
  }, [processChainFile]);

  // 数据加密并上链
  const handleEncryptAndChain = useCallback(async () => {
    if (!chainFile) {
      setChainError('请先选择一个JSON文件');
      return;
    }
    if (!chainFile.name.toLowerCase().endsWith('.json')) {
      setChainError('仅支持JSON格式文件');
      return;
    }
    if (!chainFileContent) {
      setChainError('读取文件内容失败，请重新选择文件');
      return;
    }

    setIsEncrypting(true);
    setChainError(null);
    setBlockchainStatus('pending');

    try {
      const response = await encryptAndUploadToChain({
        file: chainFile,
        did: resolvedDid,
        contractAddress: contractAddress.trim(),
        privateKey: privateKey.trim(),
        dataType: dataType.trim() || 'encrypted_file',
        providerUrl: providerUrl.trim() || 'http://127.0.0.1:7545',
        publicKeyPem: resolvedPublicKey,
        fileContent: chainFileContent
      });
      setChainResult(response);
      setBlockchainStatus('success');
    } catch (error: any) {
      console.error('上链失败:', error);
      setChainError(error?.message || '上链失败，请稍后重试');
      setBlockchainStatus('idle');
    } finally {
      setIsEncrypting(false);
    }
  }, [
    chainFile,
    contractAddress,
    privateKey,
    chainFileContent,
    resolvedDid,
    resolvedPublicKey,
    dataType,
    providerUrl
  ]);

  // 拖放处理
  const handleDrop = useCallback((event: React.DragEvent, type: 'upload' | 'chain') => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0] || null;
    if (type === 'upload') {
      setSelectedFile(file);
    } else {
      setChainFile(file);
      setChainResult(null);
      setBlockchainStatus('idle');
      processChainFile(file);
    }
  }, [processChainFile]);

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
  }, []);

  // 页面加载时读取DID文件
  useEffect(() => {
    const loadDIDFile = async () => {
      setIsLoadingDID(true);
      setDidError(null);
      try {
        const didInfo = await readFirstDIDFile();
        setDidFileInfo(didInfo);
        
        // 根据participant_info的type自动设置userType
        const typeMap: Record<string, UserType> = {
          'power_plant': 'power-plant',
          'carbon_exchange': 'carbon-exchange',
          'regulator': 'regulatory-office'
        };
        const participantType = didInfo.participant_info?.type || '';
        if (typeMap[participantType]) {
          setUserType(typeMap[participantType]);
        }
      } catch (error: any) {
        console.error('读取DID文件失败:', error);
        setDidError(error.message || '读取DID文件失败');
      } finally {
        setIsLoadingDID(false);
      }
    };

    loadDIDFile();
  }, []);

  // 导航按钮组件
  const NavButton = ({ page, label, currentPage }: { page: 'info' | 'upload' | 'chain', label: string, currentPage: string }) => (
    <button
      className={cn(
        "flex-1 px-4 py-3 text-sm font-medium transition-all duration-300",
        currentPage === page
          ? "bg-blue-600 text-white dark:bg-blue-500"
          : "bg-gray-700 text-gray-300 hover:bg-gray-600 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
      )}
      onClick={() => handlePageChange(page)}
    >
      {label}
    </button>
  );

  // 用户类型选择器组件
  const UserTypeSelector = () => (
    <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1 mb-6">
      {(['power-plant', 'carbon-exchange', 'regulatory-office'] as UserType[]).map((type) => (
        <div
          key={type}
          className={cn(
            "flex-1 px-4 py-2 text-sm font-medium rounded-md transition-all duration-300",
            userType === type
              ? "bg-blue-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
          )}
        >
          {type === 'power-plant' && '发电厂'}
          {type === 'carbon-exchange' && '碳交易所'}
          {type === 'regulatory-office' && '监管所'}
        </div>
      ))}
    </div>
  );

  // 文件上传区域组件
  const UploadArea = ({ 
    type, 
    file, 
    onFileSelect, 
    onDrop, 
    onDragOver,
    accept,
    description
  }: { 
    type: 'upload' | 'chain';
    file: File | null;
    onFileSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
    onDrop: (event: React.DragEvent) => void;
    onDragOver: (event: React.DragEvent) => void;
    accept?: string;
    description?: string;
  }) => (
    <div
      className={cn(
        "border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 mb-6",
        file 
          ? type === 'upload' 
            ? "border-green-500 bg-green-50 dark:bg-green-900/20" 
            : "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
          : "border-blue-500 bg-gray-50 dark:bg-gray-800/50 hover:bg-blue-50 dark:hover:bg-blue-900/20"
      )}
      onDrop={onDrop}
      onDragOver={onDragOver}
    >
      <div className={cn(
        "text-4xl mb-3",
        type === 'upload' ? "text-blue-500" : "text-purple-500"
      )}>
        {type === 'upload' ? '📤' : '🔗'}
      </div>
      <h3 className="text-lg font-semibold mb-2 text-gray-800 dark:text-gray-200">
        {type === 'upload' ? '选择数据文件' : '选择要上链的数据文件'}
      </h3>
      <p className="text-gray-600 dark:text-gray-400 mb-4">
        {description || '仅支持 JSON 文件，系统会解析其中的数据并上链'}
      </p>
      <label className={cn(
        "inline-flex items-center px-4 py-2 rounded-lg text-white font-medium cursor-pointer transition-all duration-300 shadow-sm hover:shadow-md",
        type === 'upload' 
          ? "bg-blue-600 hover:bg-blue-700" 
          : "bg-purple-600 hover:bg-purple-700"
      )}>
        <span className="mr-2">📁</span>
        选择文件
        <input
          type="file"
          className="hidden"
          accept={accept || '.json,.csv,.txt'}
          onChange={onFileSelect}
        />
      </label>
      {file && (
        <div className="mt-3 font-semibold text-gray-700 dark:text-gray-300">
          已选择: {file.name}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-100 dark:from-gray-900 dark:to-blue-900/30 p-4">
        {/* Header */}
        <header className="bg-gradient-to-r from-gray-800 to-blue-700 text-white p-6 text-center">
          <h1 className="text-2xl font-bold mb-2">用户信息与数据上传系统</h1>
          <p className="text-blue-100">查看用户信息、上传数据文件与数据上链</p>
        </header>

        {/* Navigation */}
        <nav className="flex bg-gray-800 dark:bg-gray-950">
          <NavButton page="info" label="用户信息" currentPage={activePage} />
          <NavButton page="upload" label="数据上传" currentPage={activePage} />
          <NavButton page="chain" label="数据上链" currentPage={activePage} />
        </nav>

        {/* Main Content */}
        <main className="p-6">
          {/* 用户信息页面 */}
          {activePage === 'info' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">用户信息</h2>
              <p className="text-gray-600 dark:text-gray-400">根据您的身份类型显示相应的信息</p>
              
              {/* 加载状态 */}
              {isLoadingDID && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 flex items-center">
                  <svg className="animate-spin h-5 w-5 text-blue-600 mr-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="text-blue-600 dark:text-blue-400">正在读取DID文件...</span>
                </div>
              )}

              {/* 错误提示 */}
              {didError && !isLoadingDID && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <div className="flex items-center">
                    <svg className="h-5 w-5 text-red-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-red-600 dark:text-red-400">{didError}</span>
                  </div>
                </div>
              )}

              {/* DID文件信息卡片 */}
              {didFileInfo && !isLoadingDID && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-green-600 dark:text-green-400 mb-4 flex items-center">
                    <span className="mr-2">✅</span>
                    已加载DID文件信息
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">文件名:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono">{didFileInfo.file_name}</span>
                    </div>
                    <div className="flex">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">文件路径:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-xs break-all">{didFileInfo.file_path}</span>
                    </div>
                  </div>
                </div>
              )}

              <UserTypeSelector />
              
              <div className="space-y-6">
                {/* 基本信息卡片 */}
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-blue-600 dark:text-blue-400 mb-4 flex items-center">
                    <span className="mr-2">🏭</span>
                    {userType === 'power-plant' && '发电厂基本信息'}
                    {userType === 'carbon-exchange' && '碳交易所基本信息'}
                    {userType === 'regulatory-office' && '监管所基本信息'}
                  </h3>
                  <div className="space-y-3">
                    {/* Name */}
                    <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">
                        {userType === 'power-plant' && '发电厂名称:'}
                        {userType === 'carbon-exchange' && '交易所名称:'}
                        {userType === 'regulatory-office' && '监管所名称:'}
                      </span>
                      <span className="text-gray-900 dark:text-gray-100">
                        {didFileInfo?.participant_info?.name || userData[userType].name}
                      </span>
                    </div>

                    {/* Specific fields by type */}
                    {userType === 'power-plant' ? (
                      <>
                        <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                          <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">发电功率:</span>
                          <span className="text-gray-900 dark:text-gray-100">{didFileInfo?.participant_info?.power_capacity || userData[userType].additionalFields['发电产量']}</span>
                        </div>
                        <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                          <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">发电方式:</span>
                          <span className="text-gray-900 dark:text-gray-100">{didFileInfo?.participant_info?.energy_type || userData[userType].additionalFields['发电方式']}</span>
                        </div>
                      </>
                    ) : userType === 'carbon-exchange' ? (
                      <>
                        <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                          <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">交易所编号:</span>
                          <span className="text-gray-900 dark:text-gray-100">{didFileInfo?.participant_info?.exchange_license || userData[userType].additionalFields['交易所编号']}</span>
                        </div>
                        <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                          <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">管辖范围:</span>
                          <span className="text-gray-900 dark:text-gray-100">{didFileInfo?.participant_info?.region || userData[userType].additionalFields['管辖范围']}</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                          <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">管辖范围:</span>
                          <span className="text-gray-900 dark:text-gray-100">{didFileInfo?.participant_info?.jurisdiction || userData[userType].additionalFields['管辖范围']}</span>
                        </div>
                        <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                          <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">监管等级:</span>
                          <span className="text-gray-900 dark:text-gray-100">{didFileInfo?.participant_info?.regulatory_level || userData[userType].additionalFields['等级']}</span>
                        </div>
                      </>
                    )}

                    {/* Registration date & status (common) */}
                    <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">注册日期:</span>
                      <span className="text-gray-900 dark:text-gray-100">{didFileInfo?.participant_info?.registration_date || '—'}</span>
                    </div>
                    <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">状态:</span>
                      <span className="text-gray-900 dark:text-gray-100">{didFileInfo?.participant_info?.status || '—'}</span>
                    </div>
                  </div>
                </div>

                {/* 身份凭证信息卡片 */}
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-blue-600 dark:text-blue-400 mb-4 flex items-center">
                    <span className="mr-2">🆔</span>
                    身份凭证信息
                  </h3>
                  <div className="space-y-3">
                    <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-20">DID:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm break-all">
                        {didFileInfo?.did || userData[userType].did}
                      </span>
                    </div>
                    <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-20">公钥:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-xs break-all">
                        {didFileInfo?.public_key_pem 
                          ? didFileInfo.public_key_pem.substring(0, 100) + '...' 
                          : userData[userType].publicKey}
                      </span>
                    </div>
                    <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">DID文件路径:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm break-all">
                        {didFileInfo?.file_path || userData[userType].didFilePath}
                      </span>
                    </div>
                    {didFileInfo?.created && (
                      <div className="flex border-b border-gray-200 dark:border-gray-700 pb-3">
                        <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">创建时间:</span>
                        <span className="text-gray-900 dark:text-gray-100 font-mono text-sm">{didFileInfo.created}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 数据上传页面 */}
          {activePage === 'upload' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">数据上传</h2>
              <p className="text-gray-600 dark:text-gray-400">上传用户数据文件，系统将计算哈希值并生成数字签名</p>
              
              <UploadArea
                type="upload"
                file={selectedFile}
                onFileSelect={(e) => handleFileSelect(e, 'upload')}
                onDrop={(e) => handleDrop(e, 'upload')}
                onDragOver={handleDragOver}
              />

              {/* 签名并保存数据 */}
              <div className="mt-4">
                <button
                  className={cn(
                    "w-full py-3 px-4 rounded-lg font-semibold text-white transition-all duration-300 shadow-sm",
                    selectedFile && !isUploading
                      ? "bg-indigo-600 hover:bg-indigo-700 hover:shadow-md"
                      : "bg-gray-400 cursor-not-allowed"
                  )}
                  disabled={!selectedFile || isUploading}
                  onClick={async () => {
                    if (!selectedFile) return;
                    try {
                      const text = await selectedFile.text();
                      const raw = text.trim();
                      if (!raw) throw new Error('文件内容为空');
                      // raw should be a string; ensure it's JSON string if needed
                      const parsed = JSON.parse(raw);
                      const payloadStr = typeof parsed === 'string' ? parsed : JSON.stringify(parsed);
                      const resolvedDataType = (() => {
                        try {
                          if (dataType && dataType.trim() && dataType !== 'encrypted_file') return dataType.trim();
                          const p = (resolvedDid || '').split(':');
                          if (p.length >= 3) return p[2].replace('_', ' ');
                          return 'carbon_data';
                        } catch (e) {
                          return 'carbon_data';
                        }
                      })();
                      const resp = await signDataByDid(payloadStr, resolvedDid, resolvedDataType);
                      setSignedResult(resp);
                    } catch (err: any) {
                      alert(`签名并保存失败: ${err?.message || err}`);
                    }
                  }}
                >
                  <span className="mr-2">📤</span>
                  签名并上传签名文件
                </button>
              </div>

              {/* 签名结果 */}
              {signedResult && (
                <div className="mt-6 bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">签名结果</h3>
                  <div className="space-y-3">
                    <div className="flex bg-white dark:bg-gray-800 rounded-lg p-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">签名文件路径:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm flex-1">{signedResult.file_path || signedResult.filePath}</span>
                    </div>
                    <div className="flex bg-white dark:bg-gray-800 rounded-lg p-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">数据哈希:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm flex-1">{signedResult.signed_package?.data_hash}</span>
                    </div>
                    <div className="flex bg-white dark:bg-gray-800 rounded-lg p-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">签名字符串:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm flex-1">{signedResult.signed_package?.signature}</span>
                    </div>
                    <div className="flex bg-white dark:bg-gray-800 rounded-lg p-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">DID:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm flex-1">{signedResult.signed_package?.did}</span>
                    </div>
                    <div className="flex bg-white dark:bg-gray-800 rounded-lg p-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">时间戳:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm flex-1">{signedResult.signed_package?.timestamp}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 数据上链页面 */}
          {activePage === 'chain' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">数据上链</h2>
              <p className="text-gray-600 dark:text-gray-400">选择数据文件，加密后上传到区块链网络</p>
              
              <UploadArea
                type="chain"
                file={chainFile}
                onFileSelect={(e) => handleFileSelect(e, 'chain')}
                onDrop={(e) => handleDrop(e, 'chain')}
                onDragOver={handleDragOver}
                accept=".json,application/json"
                description="仅支持 JSON 文件，系统会解析其中的数据并上链"
              />

              {chainPreview && (
                <div className="bg-white dark:bg-gray-900 rounded-xl p-5 border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
                    <span className="mr-2">📝</span>
                    JSON数据预览
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                    文件解析成功，以下内容会与公钥一同发送给Python后端以执行加密与上链操作。
                  </p>
                  <pre className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-xs md:text-sm text-gray-900 dark:text-gray-100 overflow-x-auto max-h-96">{JSON.stringify(chainPreview, null, 2)}</pre>
                </div>
              )}

              {chainError && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg p-4">
                  {chainError}
                </div>
              )}
              
              <button
                className={cn(
                  "w-full py-3 px-4 rounded-lg font-semibold text-white transition-all duration-300 shadow-sm",
                  chainFile && chainFileContent && !isEncrypting
                    ? "bg-purple-600 hover:bg-purple-700 hover:shadow-md"
                    : "bg-gray-400 cursor-not-allowed"
                )}
                disabled={!chainFile || !chainFileContent || isEncrypting}
                onClick={handleEncryptAndChain}
              >
                {isEncrypting ? (
                  <span className="flex items-center justify-center">
                    <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>
                    加密中...
                  </span>
                ) : (
                  <span className="flex items-center justify-center">
                    <span className="mr-2">🔒</span>
                    加密并上链
                  </span>
                )}
              </button>

              {/* 区块链状态 */}
              {blockchainStatus !== 'idle' && (
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-blue-600 dark:text-blue-400 mb-4 flex items-center">
                    <span className="mr-2">🧊</span>
                    区块链状态
                  </h3>
                  <div className="flex items-center bg-white dark:bg-gray-800 rounded-lg p-3">
                    <div className={cn(
                      "w-3 h-3 rounded-full mr-3 animate-pulse",
                      blockchainStatus === 'pending' ? "bg-yellow-500" : "bg-green-500"
                    )}></div>
                    <span className="text-gray-900 dark:text-gray-100">
                      {blockchainStatus === 'pending' ? '等待上链中...' : '上链成功'}
                    </span>
                  </div>
                </div>
              )}

              {/* 上链结果 */}
              {chainResult && (
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">上链结果</h3>
                  <div className="space-y-3">
                    <div className="flex bg-white dark:bg-gray-800 rounded-lg p-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">DID:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm flex-1">{chainResult.did}</span>
                    </div>
                    <div className="flex bg-white dark:bg-gray-800 rounded-lg p-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">密文:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm flex-1">{chainResult.cipher_text}</span>
                    </div>
                    <div className="flex bg-white dark:bg-gray-800 rounded-lg p-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-32">区块链交易哈希:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm flex-1">{chainResult.transaction_hash}</span>
                    </div>
                    <div className="flex bg-white dark:bg-gray-800 rounded-lg p-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">上链时间:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm flex-1">{chainResult.chain_timestamp}</span>
                    </div>
                    <div className="flex bg-white dark:bg-gray-800 rounded-lg p-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">文件名:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm flex-1">{chainResult.file_name}</span>
                    </div>
                    <div className="flex bg-white dark:bg-gray-800 rounded-lg p-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">数据哈希:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm flex-1">{chainResult.data_hash}</span>
                    </div>
                    <div className="flex bg-white dark:bg-gray-800 rounded-lg p-3">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">数据类型:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-mono text-sm flex-1">{chainResult.data_type}</span>
                    </div>
                    {Boolean(chainResult.data_preview) && (
                      <div className="bg-white dark:bg-gray-800 rounded-lg p-3">
                        <span className="font-semibold text-gray-700 dark:text-gray-300 block mb-2">数据预览:</span>
                        <pre className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3 text-xs md:text-sm text-gray-900 dark:text-gray-100 overflow-x-auto">{JSON.stringify(chainResult.data_preview as any, null, 2)}</pre>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="bg-gray-50 dark:bg-gray-800/50 border-t border-gray-200 dark:border-gray-700 p-4 text-center">
          <p className="text-gray-600 dark:text-gray-400 text-sm">
            能源管理系统系统 © 2025 | 保护环境，绿色发展
          </p>
        </footer>
    </div>
  );
}