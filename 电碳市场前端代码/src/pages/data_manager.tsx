import { useState } from 'react';
import { decryptMetadataFromChain, DecryptedRecord } from '@/lib/api';
import { cn } from '@/lib/utils';
import DataAnomalyDetection from './DataAnomalyDetection';
import { useNavigate } from 'react-router-dom';

export default function DataManager() {
  const [activePage, setActivePage] = useState<'data-download' | 'anomaly-detection' | 'market-prediction'>('data-download');
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [showDataResults, setShowDataResults] = useState(false);
  const [dataRecords, setDataRecords] = useState<DecryptedRecord[]>([]);
  const [isPredicting, setIsPredicting] = useState(false);
  const navigate = useNavigate();

  // 模拟数据
  const mockData = [
    {
      did: 'did:carbon:user:1234567890abcdef',
      requirements: [120, 150, 180, 210, 240],
      predictions: [115, 145, 175, 205, 235]
    },
    {
      did: 'did:carbon:user:abcdef1234567890',
      requirements: [200, 220, 240, 260, 280],
      predictions: [195, 215, 235, 255, 275]
    },
    {
      did: 'did:carbon:user:fedcba0987654321',
      requirements: [80, 100, 120, 140, 160],
      predictions: [85, 105, 125, 145, 165]
    },
    {
      did: 'did:carbon:user:9876543210abcdef',
      requirements: [300, 320, 340, 360, 380],
      predictions: [295, 315, 335, 355, 375]
    }
  ];

  const handleDownload = async () => {
    setIsDownloading(true);
    setShowDataResults(false);
    setDownloadProgress(0);
    setDataRecords([]);

    // 先给一个进度提示
    setDownloadProgress(15);

    try {
      const result = await decryptMetadataFromChain();
      setDownloadProgress(60);

      if (result && result.records) {
        setDataRecords(result.records);
      }

      // 完成
      setDownloadProgress(100);
      setTimeout(() => {
        setIsDownloading(false);
        setShowDataResults(true);
      }, 400);
    } catch (err: any) {
      console.error('下载解密失败:', err);
      setIsDownloading(false);
      setDownloadProgress(100);
      setTimeout(() => setShowDataResults(false), 500);
    }
  };

  const handlePredict = () => {
    setIsPredicting(true);
    setTimeout(() => {
      setIsPredicting(false);
      navigate('/');
    }, 1500);
  };

  const getProgressText = (progress: number) => {
    if (progress <= 30) return `下载数据... ${progress}%`;
    if (progress <= 70) return `解密数据... ${progress}%`;
    return `处理数据... ${progress}%`;
  };

  const displayData = dataRecords.length ? dataRecords : mockData;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-100 dark:from-gray-900 dark:to-blue-900/20 p-4">
        {/* Header */}
        <header className="bg-gradient-to-r from-gray-800 to-blue-600 dark:from-gray-900 dark:to-blue-800 text-white p-8 text-center">
          <h1 className="text-3xl font-bold mb-3">数据管理系统</h1>
          <p className="text-blue-100 dark:text-blue-200 text-lg">下载、检测和分析能源数据</p>
        </header>

        {/* Navigation */}
        <nav className="flex bg-gray-800 dark:bg-gray-950">
          {[
            { id: 'data-download' as const, label: '数据下载' },
            { id: 'anomaly-detection' as const, label: '异常数据检测' },
            { id: 'market-prediction' as const, label: '市场预测' }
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
          {/* Data Download Page */}
          {activePage === 'data-download' && (
            <div className="space-y-8 animate-fade-in">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">数据下载</h2>
                <p className="text-gray-600 dark:text-gray-300">从区块链下载并解密能源数据</p>
              </div>

              {/* Blockchain Status */}
              <div className="bg-gradient-to-r from-blue-600 to-blue-800 dark:from-blue-700 dark:to-blue-900 text-white p-5 rounded-xl flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-green-400 rounded-full mr-3 animate-pulse"></div>
                  <span>区块链连接成功</span>
                </div>
                <div className="bg-white/20 px-4 py-2 rounded-lg font-mono text-sm">
                  当前地址: 0x83e2e4AE4B3fe5eca85b28EA3F72fdd7De439D45
                </div>
              </div>

              {/* Download Button */}
              <div className="text-center py-8 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={handleDownload}
                  disabled={isDownloading}
                  className={cn(
                    "bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700",
                    "text-white px-8 py-4 rounded-lg font-semibold text-lg transition-all duration-300",
                    "flex items-center justify-center mx-auto shadow-lg hover:shadow-xl",
                    "disabled:opacity-50 disabled:cursor-not-allowed"
                  )}
                >
                  <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  下载并解密
                </button>
              </div>

              {/* Progress Bar */}
              {isDownloading && (
                <div className="bg-gray-50 dark:bg-gray-800/50 p-6 rounded-xl animate-slide-up">
                  <div className="bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-green-500 to-green-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${downloadProgress}%` }}
                    />
                  </div>
                  <div className="text-center font-semibold text-gray-700 dark:text-gray-300 mt-3">
                    {getProgressText(downloadProgress)}
                  </div>
                </div>
              )}

              {/* Data Results */}
              {showDataResults && (
                <div className="animate-fade-in">
                  <div className="mb-8">
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                      <svg className="w-6 h-6 mr-3 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                      </svg>
                      解密数据
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
                      {displayData.map((item, index) => (
                        <div
                          key={index}
                          className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 shadow-sm hover:shadow-md transition-all duration-300 border border-gray-200 dark:border-gray-700 hover:-translate-y-1"
                        >
                          <h4 className="text-blue-600 dark:text-blue-400 font-semibold text-lg mb-4">
                            数据记录 #{index + 1}
                          </h4>
                          
                          <div className="space-y-3">
                            <div className="flex">
                              <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-16">DID:</span>
                              <span className="text-gray-600 dark:text-gray-400 break-all">{item.did}</span>
                            </div>
                            <div className="flex">
                              <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-20">用户需求:</span>
                              <span className="text-gray-600 dark:text-gray-400">
                                [{item.requirements?.join(', ') ?? '-'}]
                              </span>
                            </div>
                            <div className="flex">
                              <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-20">用户预测:</span>
                              <span className="text-gray-600 dark:text-gray-400">
                                [{item.predictions?.join(', ') ?? '-'}]
                              </span>
                            </div>
                            {(item as any).error && (
                              <div className="mt-2 text-sm text-red-500">错误: {(item as any).error}</div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Anomaly Detection Page */}
          {activePage === 'anomaly-detection' && (
            <DataAnomalyDetection />
          )}

          {/* Market Prediction Page */}
          {activePage === 'market-prediction' && (
            <div className="animate-fade-in">
              <div className="text-center space-y-2 mb-8">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">市场预测</h2>
                <p className="text-gray-600 dark:text-gray-300">基于历史数据预测能源市场趋势</p>
              </div>
              
              {/* 企业数据展示 */}
              <div className="mb-8">
                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                  <svg className="w-6 h-6 mr-3 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  企业数据预测
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
                  {displayData.map((item, index) => (
                    <div
                      key={index}
                      className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 shadow-sm hover:shadow-md transition-all duration-300 border border-gray-200 dark:border-gray-700 hover:-translate-y-1"
                    >
                      <h4 className="text-blue-600 dark:text-blue-400 font-semibold text-lg mb-4">
                        企业 #{index + 1}
                      </h4>
                      
                      <div className="space-y-3">
                        <div className="flex">
                          <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-16">DID:</span>
                          <span className="text-gray-600 dark:text-gray-400 break-all">{item.did}</span>
                        </div>
                        <div className="flex">
                          <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-20">需求趋势:</span>
                          <span className="text-gray-600 dark:text-gray-400">
                            [{item.requirements?.join(', ') ?? '-'}]
                          </span>
                        </div>
                        <div className="flex">
                          <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-20">预测趋势:</span>
                          <span className="text-gray-600 dark:text-gray-400">
                            [{item.predictions?.join(', ') ?? '-'}]
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* 预测按钮 */}
              <div className="text-center py-8 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={handlePredict}
                  disabled={isPredicting}
                  className={cn(
                    "bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700",
                    "text-white px-8 py-4 rounded-lg font-semibold text-lg transition-all duration-300",
                    "flex items-center justify-center mx-auto shadow-lg hover:shadow-xl",
                    "disabled:opacity-50 disabled:cursor-not-allowed"
                  )}
                >
                  {isPredicting ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      预测中...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      开始市场预测
                    </>
                  )}
                </button>
                {isPredicting && (
                  <p className="mt-4 text-gray-600 dark:text-gray-400">正在分析市场趋势，请稍候...</p>
                )}
              </div>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="text-center py-6 text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-gray-800 text-sm">
          能源管理系统系统 © 2025 | 保护环境，绿色发展
        </footer>
    </div>
  );
}