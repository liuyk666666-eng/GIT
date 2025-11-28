import React, { useState, useCallback, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { listSignedFiles, verifySignedFile, verifySignedFileOnChain, buildAndUploadMerkleToChain, verifyTraceability, listRegisteredUsers, getUserByDID } from '@/lib/api';

// 类型定义
type PageType = 'signature-management' | 'on-chain-files' | 'data-traceability';

interface SignatureData {
  name: string;
  filePath: string;
  did: string;
  signature: string;
  dataHash?: string;
  dataType?: string;
  timestamp?: string;
  data?: string;
}

// TraceResult replaced by dynamic backend response stored in traceResult state (any)



// 子组件：签名卡片
interface SignatureCardProps {
  data: SignatureData;
  showChainVerify?: boolean;
  onVerify: (data: SignatureData) => void;
  onChainVerify?: (data: SignatureData) => void;
  user?: { did?: string; name?: string; participant_type?: string; registration_date?: string; public_key?: string } | null;
}

// 子组件：签名卡片
const SignatureCard: React.FC<SignatureCardProps> = ({ 
  data, 
  showChainVerify = false, 
  onVerify, 
  onChainVerify 
  , user = null
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // 处理卡片点击
  const handleCardClick = () => {
    setShowTooltip(true);
  };

  // 处理tooltip关闭
  const handleCloseTooltip = () => {
    setShowTooltip(false);
  };

  // 点击外部关闭tooltip
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showTooltip && cardRef.current && !cardRef.current.contains(event.target as Node)) {
        setShowTooltip(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showTooltip]);

  const tooltipContent = showChainVerify 
    ? JSON.stringify({
        data_hash: data.dataHash,
        data_type: data.dataType,
        did: data.did,
        timestamp: data.timestamp
      }, null, 2)
    : JSON.stringify({
        data: data.data,
        data_type: data.dataType,
        data_hash: data.dataHash,
        signature: data.signature,
        did: data.did,
        timestamp: data.timestamp,
        metadata: { source: "demo", index: "test" },
        version: "1.0"
      }, null, 2);

  return (
    <div 
      ref={cardRef}
      className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 shadow-sm hover:shadow-md transition-all duration-300 border border-gray-200 dark:border-gray-700 hover:-translate-y-1 relative cursor-pointer"
      onClick={handleCardClick}
    >
      <h3 className="text-blue-600 dark:text-blue-400 font-semibold text-lg mb-4">
        {user?.name || data.name}
      </h3>
      <div className="space-y-3">
        {user ? (
          <div className="bg-white/5 rounded p-2 mb-2">
            <div className="flex">
              <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-20">用户名:</span>
              <span className="text-gray-600 dark:text-gray-400 break-all">{user.name}</span>
            </div>
              <div className="flex">
              <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-20">用户类型:</span>
              <span className="text-gray-600 dark:text-gray-400 break-all">{(user.participant_type === 'power_plant' && '发电厂') || (user.participant_type === 'carbon_exchange' && '碳交易所') || (user.participant_type === 'regulator' && '监管所') || user.participant_type}</span>
            </div>
            <div className="flex">
              <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-20">注册时间:</span>
              <span className="text-gray-600 dark:text-gray-400 break-all">{user.registration_date}</span>
            </div>
            <div className="flex">
              <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-20">公钥:</span>
              <span className="text-gray-600 dark:text-gray-400 break-all font-mono text-sm">{user.public_key}</span>
            </div>
          </div>
        ) : null}
        <div className="flex">
          <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-20">文件名:</span>
          <span className="text-gray-600 dark:text-gray-400 break-all">{data.filePath}</span>
        </div>
        <div className="flex">
          <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-16">DID:</span>
          <span className="text-gray-600 dark:text-gray-400 break-all">{data.did}</span>
        </div>
      </div>

      <div className="flex justify-between mt-4">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onVerify(data);
          }}
          className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 shadow hover:shadow-md"
        >
          <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          验证签名
        </button>

        {showChainVerify && onChainVerify && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onChainVerify(data);
            }}
            className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 shadow hover:shadow-md"
          >
            <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            链上验证
          </button>
        )}
      </div>

      {/* Tooltip - 点击显示 */}
      {showTooltip && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-top p-4"
          onClick={handleCloseTooltip}
        >
          <div 
            className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto shadow-2xl border border-gray-200 dark:border-gray-700 relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 关闭按钮 */}
            <button
              onClick={handleCloseTooltip}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors duration-200"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4 text-center pr-8">
              详细信息
            </h3>
            <pre className="text-sm font-mono text-gray-700 dark:text-gray-300 whitespace-pre-wrap bg-gray-100 dark:bg-gray-800 p-4 rounded-lg">
              {tooltipContent}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

// 子组件：模态框
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-gray-900 rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200 dark:border-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6 text-center">
          {title}
        </h2>
        {children}
        <button
          onClick={onClose}
          className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-all duration-300 shadow hover:shadow-md block mx-auto mt-6"
        >
          关闭
        </button>
      </div>
    </div>
  );
};

export default function MerkleSystem() {
  const [activePage, setActivePage] = useState<PageType>('signature-management');
  const [isChaining, setIsChaining] = useState(false);
  const [fileDataList, setFileDataList] = useState<any[]>([]);
  const [userMap, setUserMap] = useState<Record<string, any>>({});
  const [onChainList, setOnChainList] = useState<any[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [traceResult, setTraceResult] = useState<any | null>(null);
  const [isTracing, setIsTracing] = useState(false);

  // 模态框状态
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [chainVerifyModalOpen, setChainVerifyModalOpen] = useState(false);
  const [chainModalOpen, setChainModalOpen] = useState(false);
  const [modalData, setModalData] = useState<SignatureData | null>(null);
  const [chainUploadResult, setChainUploadResult] = useState<any | null>(null);
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [chainVerifyResult, setChainVerifyResult] = useState<any>(null);

  // NOTE: Removed random public key generator; public key is provided by backend verify response

  // 处理验证签名
  const handleVerify = useCallback((data: SignatureData, dir: 'file_data' | 'file_data_onBlock' = 'file_data') => {
    setModalData(data);
    setVerifyModalOpen(true);
    (async () => {
      try {
        const fname = ((data as any).filePath || (data as any).file_name || data.name).split('/').pop();
        const result = await verifySignedFile(fname, dir);
        setVerifyResult(result);
        setVerifyModalOpen(true);
      } catch (err) {
        alert(`签名验证失败: ${err}`);
      }
    })();
  }, []);

  // 处理链上验证
  const handleChainVerify = useCallback((data: SignatureData) => {
    setModalData(data);
    setChainVerifyModalOpen(true);
    (async () => {
      try {
        const fname = ((data as any).filePath || (data as any).file_name || data.name).split('/').pop();
        const result = await verifySignedFileOnChain(fname, 'file_data_onBlock');
        setChainVerifyResult(result);
        setChainVerifyModalOpen(true);
      } catch (err) {
        alert(`链上验证失败: ${err}`);
      }
    })();
  }, []);

  // 处理上链
  const handleChain = useCallback(async () => {
    setIsChaining(true);
    try {
      const res = await buildAndUploadMerkleToChain();
      setIsChaining(false);
      setChainUploadResult(res);
      setChainModalOpen(true);
      // 刷新数据列表
      const list1 = await listSignedFiles('file_data');
      const list2 = await listSignedFiles('file_data_onBlock');
      setFileDataList(list1.files || []);
      setOnChainList(list2.files || []);
    } catch (err) {
      setIsChaining(false);
      alert(`上链失败: ${err}`);
    }
  }, []);

  // 处理文件选择
  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setSelectedFile(file);
  }, []);

  // 处理溯源
  const handleTrace = useCallback(async () => {
    if (!selectedFile) return;
    
    setIsTracing(true);
      try {
        // 读取文件内容
        const text = await selectedFile.text();
        const json = JSON.parse(text);
        // 如果文件是用来构建 Merkle 的签名数据包，签名数据包通常包含 data 字段，使用该字段作为 raw_data
        const rawData = typeof json.data === 'string' ? json.data : JSON.stringify(json.data ?? json);
        const did = json.did || json.id;
        // 调用后端链上验证接口（raw_data 需要为字符串），contract_address 由后端回退到默认无须传入
        // Only include contract_address when provided to avoid sending empty values
        const traceRequest = { raw_data: rawData, user_did: did } as any;
        const response = await verifyTraceability(traceRequest);
        setTraceResult({ did, response });
      } catch (err) {
      console.error('溯源失败', err);
      setTraceResult(null);
    } finally {
      setIsTracing(false);
    }
  }, [selectedFile]);

  // 页面加载时加载文件列表
  useEffect(() => {
    (async () => {
      try {
        const list1 = await listSignedFiles('file_data');
        const list2 = await listSignedFiles('file_data_onBlock');
        setFileDataList(list1.files || []);
        setOnChainList(list2.files || []);
        try {
          const usersResp = await listRegisteredUsers();
          if (usersResp && usersResp.success) {
            const usersList = usersResp.users || [];
            const map: Record<string, any> = {};
            usersList.forEach((u: any) => {
              if (u.did) map[u.did] = u;
            });
            setUserMap(map);
          }
        } catch (err) {
          // ignore user loading failure
          console.error('加载用户信息失败', err);
        }
      } catch (err) {
        console.error('列文件失败', err);
      }
    })();
  }, []);

  // 如果当前文件列表中包含未加载的 DID，则尝试按 DID 单独拉取它们的用户信息
  useEffect(() => {
    const loadMissingUsers = async () => {
      const dids: string[] = [];
      [...fileDataList, ...onChainList].forEach(f => { if (f && f.did) dids.push(f.did); });
      const missing = dids.filter(d => d && !userMap[d]);
      for (const d of missing) {
        try {
          const res = await getUserByDID(d);
          if (res && res.success && res.user) {
            setUserMap(prev => ({ ...prev, [d]: res.user }));
          }
        } catch (err) {
          // ignore, not all DIDs are registered
        }
      }
    };
    if ((fileDataList.length || onChainList.length) && Object.keys(userMap).length < 1) {
      loadMissingUsers();
    }
  }, [fileDataList, onChainList]);

  // 拖放处理
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      setSelectedFile(file);
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-100 dark:from-gray-900 dark:to-blue-900/20 p-4">
        {/* Blockchain Status */}
        <div className="bg-gradient-to-r from-green-500 to-green-600 dark:from-green-600 dark:to-green-700 text-white p-5 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-white rounded-full mr-3 animate-pulse"></div>
            <span>区块链连接成功</span>
          </div>
          <div className="bg-white/20 px-4 py-2 rounded-lg font-mono text-sm">
            当前地址: 0x83e2e4AE4B3fe5eca85b28EA3F72fdd7De439D45
          </div>
        </div>

        {/* Header */}
        <header className="bg-gradient-to-r from-gray-800 to-blue-600 dark:from-gray-900 dark:to-blue-800 text-white p-8 text-center">
          <h1 className="text-3xl font-bold mb-3">签名文件管理与上链系统</h1>
          <p className="text-blue-100 dark:text-blue-200 text-lg">查看签名文件并执行上链操作</p>
        </header>

        {/* Navigation */}
        <nav className="flex bg-gray-800 dark:bg-gray-950">
          {[
            { id: 'signature-management' as PageType, label: '签名文件管理' },
            { id: 'on-chain-files' as PageType, label: '链上签名文件' },
            { id: 'data-traceability' as PageType, label: '数据溯源' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={cn(
                "flex-1 py-4 px-6 text-white font-medium transition-all duration-300",
                "hover:bg-white/10 focus:outline-none",
                activePage === item.id
                  ? "bg-blue-600 dark:bg-blue-700 font-semibold"
                  : "bg-transparent"
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Main Content */}
        <main className="p-8">
          {/* Signature Management Page */}
          {activePage === 'signature-management' && (
            <div className="space-y-8 animate-fade-in">
              {/* Power Plant Section */}
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                  <svg className="w-6 h-6 mr-3 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  发电厂签名文件
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {fileDataList
                    .filter(f => (f.did || '').includes(':power_plant:'))
                    .map((f, index) => (
                      <SignatureCard
                        key={f.file_name + index}
                        data={{
                          name: f.file_name,
                          filePath: f.file_name,
                          did: f.did,
                          signature: f.signature,
                          dataHash: f.data_hash,
                          dataType: f.data_type,
                          timestamp: f.timestamp,
                          data: f.data
                        }}
                        onVerify={handleVerify}
                        user={userMap[f.did] || null}
                      />
                  ))}
                </div>
              </div>

              {/* Carbon Exchange Section */}
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                  <svg className="w-6 h-6 mr-3 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                  碳交易所签名文件
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {fileDataList
                    .filter(f => (f.did || '').includes(':carbon_exchange:'))
                    .map((f, index) => (
                      <SignatureCard
                        key={f.file_name + index}
                        data={{
                          name: f.file_name,
                          filePath: f.file_name,
                          did: f.did,
                          signature: f.signature,
                          dataHash: f.data_hash,
                          dataType: f.data_type,
                          timestamp: f.timestamp,
                          data: f.data
                        }}
                        onVerify={handleVerify}
                        user={userMap[f.did] || null}
                      />
                  ))}
                </div>
              </div>

              {/* Regulator Section */}
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                  <svg className="w-6 h-6 mr-3 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  监管所签名文件
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {fileDataList
                    .filter(f => (f.did || '').includes(':regulator:'))
                    .map((f, index) => (
                      <SignatureCard
                        key={f.file_name + index}
                        data={{
                          name: f.file_name,
                          filePath: f.file_name,
                          did: f.did,
                          signature: f.signature,
                          dataHash: f.data_hash,
                          dataType: f.data_type,
                          timestamp: f.timestamp,
                          data: f.data
                        }}
                        onVerify={handleVerify}
                        user={userMap[f.did] || null}
                      />
                  ))}
                </div>
              </div>

              {/* Chain Button */}
              <div className="text-center pt-8 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={handleChain}
                  disabled={isChaining}
                  className={cn(
                    "bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700",
                    "text-white px-8 py-4 rounded-lg font-semibold text-lg transition-all duration-300",
                    "shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed",
                    "flex items-center justify-center mx-auto"
                  )}
                >
                  {isChaining ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      上链中...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                      </svg>
                      上链
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* On-chain Files Page */}
          {activePage === 'on-chain-files' && (
            <div className="space-y-8 animate-fade-in">
              <div className="text-center space-y-2 mb-8">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">链上签名文件</h2>
                <p className="text-gray-600 dark:text-gray-300">以下是已上链的签名文件，可验证其完整性和有效性</p>
              </div>

              {/* Power Plant Section */}
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                  <svg className="w-6 h-6 mr-3 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  发电厂签名文件
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {onChainList
                    .filter(f => (f.did || '').includes(':power_plant:'))
                    .map((f, idx) => (
                      <SignatureCard
                        key={((f as any).file_name || f.filePath) + idx}
                        data={{
                          name: (f as any).file_name || f.filePath || f.did,
                          filePath: (f as any).file_name || f.filePath || f.did,
                          did: f.did,
                          signature: (f as any).signature,
                          dataHash: (f as any).data_hash,
                          dataType: (f as any).data_type,
                          timestamp: (f as any).timestamp,
                          data: (f as any).data
                        }}
                        showChainVerify
                        onVerify={(d) => handleVerify(d, 'file_data_onBlock')}
                        onChainVerify={handleChainVerify}
                        user={userMap[f.did] || null}
                      />
                    ))}
                </div>
              </div>

              {/* Carbon Exchange Section */}
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                  <svg className="w-6 h-6 mr-3 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                  碳交易所签名文件
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {onChainList
                    .filter(f => (f.did || '').includes(':carbon_exchange:'))
                    .map((f, idx) => (
                      <SignatureCard
                        key={((f as any).file_name || f.filePath) + idx}
                        data={{
                          name: (f as any).file_name || f.filePath || f.did,
                          filePath: (f as any).file_name || f.filePath || f.did,
                          did: f.did,
                          signature: (f as any).signature,
                          dataHash: (f as any).data_hash,
                          dataType: (f as any).data_type,
                          timestamp: (f as any).timestamp,
                          data: (f as any).data
                        }}
                        showChainVerify
                        onVerify={(d) => handleVerify(d, 'file_data_onBlock')}
                        onChainVerify={handleChainVerify}
                        user={userMap[f.did] || null}
                      />
                    ))}
                </div>
              </div>

              {/* Regulator Section */}
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                  <svg className="w-6 h-6 mr-3 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  监管所签名文件
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {onChainList
                    .filter(f => (f.did || '').includes(':regulator:'))
                    .map((f, idx) => (
                      <SignatureCard
                        key={((f as any).file_name || f.filePath) + idx}
                        data={{
                          name: (f as any).file_name || f.filePath || f.did,
                          filePath: (f as any).file_name || f.filePath || f.did,
                          did: f.did,
                          signature: (f as any).signature,
                          dataHash: (f as any).data_hash,
                          dataType: (f as any).data_type,
                          timestamp: (f as any).timestamp,
                          data: (f as any).data
                        }}
                        showChainVerify
                        onVerify={(d) => handleVerify(d, 'file_data_onBlock')}
                        onChainVerify={handleChainVerify}
                        user={userMap[f.did] || null}
                      />
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* Data Traceability Page */}
          {activePage === 'data-traceability' && (
            <div className="animate-fade-in">
              <div className="text-center space-y-2 mb-8">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">数据溯源</h2>
                <p className="text-gray-600 dark:text-gray-300">上传数据文件，验证其在区块链上的存在性和完整性</p>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center">
                  <svg className="w-5 h-5 mr-3 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  数据文件溯源
                </h3>

                <div 
                  className={cn(
                    "border-2 border-dashed border-blue-500 rounded-xl p-8 text-center transition-all duration-300 mb-6",
                    selectedFile ? "bg-green-50 dark:bg-green-900/20 border-green-500" : "bg-white dark:bg-gray-900"
                  )}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                >
                  <svg className="w-12 h-12 text-blue-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <h4 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">选择数据文件</h4>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">仅支持 JSON 文件，系统会解析其中的数据并上链</p>
                  
                  <label className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-6 py-3 rounded-lg cursor-pointer transition-all duration-300 shadow hover:shadow-md inline-block">
                    <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
                    </svg>
                    选择文件
                    <input 
                      type="file" 
                      className="hidden" 
                      accept=".json,.csv,.txt"
                      onChange={handleFileSelect}
                    />
                  </label>

                  {selectedFile && (
                    <div className="mt-4 font-semibold text-green-600 dark:text-green-400">
                      已选择: {selectedFile.name}
                    </div>
                  )}
                </div>

                <button
                  onClick={handleTrace}
                  disabled={!selectedFile || isTracing}
                  className={cn(
                    "bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700",
                    "text-white w-full py-4 rounded-lg font-semibold text-lg transition-all duration-300",
                    "shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                  )}
                >
                  {isTracing ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      溯源中...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      开始溯源
                    </>
                  )}
                </button>

                {/* Trace Results */}
                {traceResult && (
                  <div className="mt-8 animate-slide-up">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">溯源结果</h3>
                    <div className="space-y-4">
                      <div className="flex bg-white dark:bg-gray-800 rounded-lg p-4">
                        <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">用户DID:</span>
                        <span className="text-gray-600 dark:text-gray-400 font-mono break-all">{traceResult.did}</span>
                      </div>
                      <div className="flex bg-white dark:bg-gray-800 rounded-lg p-4">
                        <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">溯源状态:</span>
                        <span className="text-green-600 dark:text-green-400 font-medium">{traceResult.response?.message || (traceResult.response?.success ? '成功' : '失败')}</span>
                      </div>
                      <div className="flex bg-white dark:bg-gray-800 rounded-lg p-4">
                        <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">数据哈希:</span>
                        <span className="text-gray-600 dark:text-gray-400 font-mono break-all">{traceResult.response?.data_hash}</span>
                      </div>
                      <div className="flex bg-white dark:bg-gray-800 rounded-lg p-4">
                        <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">Merkle证明:</span>
                        <span className="text-gray-600 dark:text-gray-400 font-mono break-all">{traceResult.response?.proof_valid ? '有效' : '无效'}</span>
                      </div>
                      <div className="flex bg-white dark:bg-gray-800 rounded-lg p-4">
                        <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-24">区块链根哈希匹配:</span>
                        <span className="text-gray-600 dark:text-gray-400 font-mono break-all">{traceResult.response?.blockchain_match ? '匹配' : '不匹配'}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="text-center py-6 text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-gray-800 text-sm">
          能源管理系统系统 © 2025 | 保护环境，绿色发展
        </footer>

      {/* Verify Modal */}
      <Modal
        isOpen={verifyModalOpen}
        onClose={() => setVerifyModalOpen(false)}
        title="签名验证结果"
      >
        {modalData && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">DID标识</h3>
              <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm">
                {modalData.did}
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">签名</h3>
              <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm">
                {modalData.signature}
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">公钥</h3>
              <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm">
                {verifyResult?.public_key_pem ?? '未提供'}
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">验证详情</h3>
              <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm whitespace-pre">
{`数据哈希: ${modalData.dataHash}
参与方类型: ${modalData.dataType}
数据DID: ${modalData.did}`}
              </div>
            </div>
            
            {verifyResult && (
              <div className={`p-4 rounded-lg text-center ${verifyResult.valid ? 'bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-green-600' : 'bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600'}`}>
                <div className="flex items-center justify-center font-semibold">
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={verifyResult.valid ? 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' : 'M6 18L18 6M6 6l12 12'} />
                  </svg>
                  {verifyResult.valid ? '验证通过' : '验证失败'}
                </div>
                {verifyResult.error && <div className="mt-2 text-sm">{verifyResult.error}</div>}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Chain Verify Modal */}
      <Modal
        isOpen={chainVerifyModalOpen}
        onClose={() => setChainVerifyModalOpen(false)}
        title="链上验证结果"
      >
        {modalData && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">DID标识</h3>
              <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm">
                {modalData.did}
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">数据哈希</h3>
              <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm">
                {modalData.dataHash}
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">参与方类型</h3>
              <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm">
                {modalData.dataType}
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">Merkle树根</h3>
              <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm">
                层级根哈希(Merkle): {chainVerifyResult?.trace_result?.merkle_root_hash || '未知'}
                <br />
                链上根哈希(区块链): {chainVerifyResult?.trace_result?.blockchain_root_hash || '未知'}
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">验证详情</h3>
              <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm whitespace-pre">
{`Merkle证明: ${chainVerifyResult?.trace_result?.proof_valid ? '有效' : '无效'}
区块链根哈希匹配: ${chainVerifyResult?.trace_result?.blockchain_match ? '匹配' : '不匹配'}
详情: ${JSON.stringify(chainVerifyResult?.trace_result ?? {}, null, 2)}`}
              </div>
            </div>
            
            <div className={`p-4 rounded-lg text-center ${chainVerifyResult?.trace_result?.proof_valid && chainVerifyResult?.trace_result?.blockchain_match ? 'bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-green-600' : 'bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600'}`}>
              <div className="flex items-center justify-center font-semibold">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={chainVerifyResult?.trace_result?.proof_valid && chainVerifyResult?.trace_result?.blockchain_match ? 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' : 'M6 18L18 6M6 6l12 12'} />
                </svg>
                {chainVerifyResult?.trace_result?.proof_valid && chainVerifyResult?.trace_result?.blockchain_match ? '链上验证通过' : '链上验证失败'}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Chain Modal */}
      <Modal
        isOpen={chainModalOpen}
        onClose={() => setChainModalOpen(false)}
        title="上链结果"
      >
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">Merkle树路径</h3>
            <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg">
              power_plant → carbon_exchange → regulator
            </div>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">Merkle树结构</h3>
            <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-xs overflow-x-auto">
              <pre className="whitespace-pre">
{chainUploadResult ? JSON.stringify(chainUploadResult.chain_tree, null, 2) : '无 Merkle 树信息'}
              </pre>
            </div>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">Merkle树根哈希</h3>
            <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm whitespace-pre">
              {chainUploadResult ? (
                <div>
                  <div>发电厂根哈希: {chainUploadResult.chain_tree?.power_plant?.root_hash || 'N/A'}</div>
                  <div>碳交易所根哈希: {chainUploadResult.chain_tree?.carbon_exchange?.root_hash || 'N/A'}</div>
                  <div>监管所根哈希: {chainUploadResult.chain_tree?.regulator?.root_hash || 'N/A'}</div>
                  <div>最终根哈希: {chainUploadResult.chain_tree?.final_root_hash || 'N/A'}</div>
                </div>
              ) : '无根哈希'}
            </div>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">上链交易信息</h3>
            <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm whitespace-pre">
              {chainUploadResult ? (
                <div>
                  <div>上传结果 :</div>
                  <pre className="text-xs whitespace-pre-wrap">{JSON.stringify(chainUploadResult.upload_results || {}, null, 2)}</pre>
                </div>
              ) : '无上链信息'}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

 
