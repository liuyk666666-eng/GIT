import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { submitRegistration } from '@/lib/api';

export default function Register() {
  const [activePage, setActivePage] = useState<'power-plant' | 'carbon-exchange' | 'regulatory-office'>('power-plant');
  const [showModal, setShowModal] = useState(false);
  const [modalData, setModalData] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // 发电厂表单状态
  const [powerPlantForm, setPowerPlantForm] = useState({
    name: '',
    production: '',
    method: ''
  });

  // 碳交易所表单状态
  const [carbonExchangeForm, setCarbonExchangeForm] = useState({
    name: '',
    code: '',
    jurisdiction: ''
  });

  // 监管所表单状态
  const [regulatoryOfficeForm, setRegulatoryOfficeForm] = useState({
    name: '',
    jurisdiction: '',
    level: ''
  });

  // 处理发电厂表单提交
  const handlePowerPlantSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = `
      发电厂名称: ${powerPlantForm.name}
      发电产量: ${powerPlantForm.production} MW
      发电方式: ${powerPlantForm.method}
    `;
    setModalData(data);
    setShowModal(true);
  };

  // 处理碳交易所表单提交
  const handleCarbonExchangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = `
      交易所名称: ${carbonExchangeForm.name}
      交易所编号: ${carbonExchangeForm.code}
      管辖范围: ${carbonExchangeForm.jurisdiction}
    `;
    setModalData(data);
    setShowModal(true);
  };

  // 处理监管所表单提交
  const handleRegulatoryOfficeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = `
      监管所名称: ${regulatoryOfficeForm.name}
      管辖范围: ${regulatoryOfficeForm.jurisdiction}
      监管等级: ${regulatoryOfficeForm.level}
    `;
    setModalData(data);
    setShowModal(true);
  };

  // 确认提交
  const handleConfirmSubmit = async () => {
    setShowModal(false);
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      // 根据 activePage 构建注册信息
      let payload: any = { type: '', name: '' };
      if (activePage === 'power-plant') {
        payload = {
          type: 'power_plant',
          name: powerPlantForm.name,
          power_capacity: powerPlantForm.production,
          energy_type: powerPlantForm.method
        };
      } else if (activePage === 'carbon-exchange') {
        payload = {
          type: 'carbon_exchange',
          name: carbonExchangeForm.name,
          exchange_license: carbonExchangeForm.code,
          region: carbonExchangeForm.jurisdiction
        };
      } else {
        payload = {
          type: 'regulator',
          name: regulatoryOfficeForm.name,
          jurisdiction: regulatoryOfficeForm.jurisdiction,
          regulatory_level: regulatoryOfficeForm.level
        };
      }

      const resp = await submitRegistration(payload);
      if (!resp.success) {
        setError(resp.message || '提交失败');
      } else {
        setSuccessMsg('申请已提交，等待审批');
        // 清空表单
        setPowerPlantForm({ name: '', production: '', method: '' });
        setCarbonExchangeForm({ name: '', code: '', jurisdiction: '' });
        setRegulatoryOfficeForm({ name: '', jurisdiction: '', level: '' });
      }
    } catch (e: any) {
      setError(e.message || '网络错误');
    } finally {
      setLoading(false);
    }
  };

  // 导航按钮配置
  const navButtons = [
    { id: 'power-plant' as const, label: '发电厂管理', icon: '⚡' },
    { id: 'carbon-exchange' as const, label: '碳交易所管理', icon: '🌍' },
    { id: 'regulatory-office' as const, label: '监管所管理', icon: '🏛️' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-blue-900 p-4">
        {/* 头部 */}
        <header className="bg-gradient-to-r from-gray-800 to-blue-600 text-white p-6 text-center">
          <h1 className="text-3xl font-bold mb-2">能源管理系统</h1>
          <p className="text-blue-100">统一管理发电厂、碳交易所和监管所信息</p>
        </header>

        {/* 导航 */}
        <nav className="flex bg-gray-700 dark:bg-gray-900">
          {navButtons.map((button) => (
            <button
              key={button.id}
              onClick={() => setActivePage(button.id)}
              className={cn(
                "flex-1 py-4 px-6 text-white font-medium transition-all duration-300 hover:bg-white/10 focus:outline-none",
                activePage === button.id && "bg-blue-500 font-semibold"
              )}
            >
              {button.label}
            </button>
          ))}
        </nav>

        {/* 主要内容 */}
        <main className="p-8">
          {/* 发电厂页面 */}
          {activePage === 'power-plant' && (
            <div className="animate-fade-in">
              <div className="text-5xl text-center mb-6">⚡</div>
              <h2 className="text-2xl font-semibold mb-2 text-gray-800 dark:text-white">
                发电厂信息录入
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                请填写发电厂的基本信息
              </p>

              <form onSubmit={handlePowerPlantSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="plant-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    发电厂名称
                  </label>
                  <input
                    type="text"
                    id="plant-name"
                    value={powerPlantForm.name}
                    onChange={(e) => setPowerPlantForm({ ...powerPlantForm, name: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="请输入发电厂名称"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="production" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    发电产量 (MW)
                  </label>
                  <input
                    type="number"
                    id="production"
                    value={powerPlantForm.production}
                    onChange={(e) => setPowerPlantForm({ ...powerPlantForm, production: e.target.value })}
                    min="0"
                    step="0.1"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="请输入发电产量，单位MW"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="power-method" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    发电方式
                  </label>
                  <select
                    id="power-method"
                    value={powerPlantForm.method}
                    onChange={(e) => setPowerPlantForm({ ...powerPlantForm, method: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    required
                  >
                    <option value="">请选择发电方式</option>
                    <option value="风力">风力发电</option>
                    <option value="火力">火力发电</option>
                    <option value="水力">水力发电</option>
                    <option value="太阳能">太阳能发电</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-4 rounded-lg font-medium hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform hover:-translate-y-1 shadow-lg hover:shadow-xl"
                >
                  提交发电厂信息
                </button>
              </form>
              {loading && <div className="mt-4 text-blue-600">提交中...</div>}
              {error && <div className="mt-4 bg-red-100 text-red-700 p-3 rounded text-sm">错误: {error}</div>}
              {successMsg && <div className="mt-4 bg-blue-100 text-blue-800 p-3 rounded text-sm">{successMsg}</div>}
            </div>
          )}

          {/* 碳交易所页面 */}
          {activePage === 'carbon-exchange' && (
            <div className="animate-fade-in">
              <div className="text-5xl text-center mb-6">🌍</div>
              <h2 className="text-2xl font-semibold mb-2 text-gray-800 dark:text-white">
                碳交易所信息录入
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                请填写碳交易所的基本信息
              </p>

              <form onSubmit={handleCarbonExchangeSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="exchange-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    交易所名称
                  </label>
                  <input
                    type="text"
                    id="exchange-name"
                    value={carbonExchangeForm.name}
                    onChange={(e) => setCarbonExchangeForm({ ...carbonExchangeForm, name: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="请输入交易所名称"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="exchange-code" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    交易所编号
                  </label>
                  <input
                    type="text"
                    id="exchange-code"
                    value={carbonExchangeForm.code}
                    onChange={(e) => setCarbonExchangeForm({ ...carbonExchangeForm, code: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="请输入交易所编号"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="jurisdiction" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    管辖范围
                  </label>
                  <input
                    type="text"
                    id="jurisdiction"
                    value={carbonExchangeForm.jurisdiction}
                    onChange={(e) => setCarbonExchangeForm({ ...carbonExchangeForm, jurisdiction: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="请输入管辖范围"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-4 rounded-lg font-medium hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform hover:-translate-y-1 shadow-lg hover:shadow-xl"
                >
                  提交交易所信息
                </button>
              </form>
              {loading && <div className="mt-4 text-blue-600">提交中...</div>}
              {error && <div className="mt-4 bg-red-100 text-red-700 p-3 rounded text-sm">错误: {error}</div>}
              {successMsg && <div className="mt-4 bg-blue-100 text-blue-800 p-3 rounded text-sm">{successMsg}</div>}
            </div>
          )}

          {/* 监管所页面 */}
          {activePage === 'regulatory-office' && (
            <div className="animate-fade-in">
              <div className="text-5xl text-center mb-6">🏛️</div>
              <h2 className="text-2xl font-semibold mb-2 text-gray-800 dark:text-white">
                监管所信息录入
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                请填写监管所的基本信息
              </p>

              <form onSubmit={handleRegulatoryOfficeSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="office-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    监管所名称
                  </label>
                  <input
                    type="text"
                    id="office-name"
                    value={regulatoryOfficeForm.name}
                    onChange={(e) => setRegulatoryOfficeForm({ ...regulatoryOfficeForm, name: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="请输入监管所名称"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="office-jurisdiction" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    管辖范围
                  </label>
                  <input
                    type="text"
                    id="office-jurisdiction"
                    value={regulatoryOfficeForm.jurisdiction}
                    onChange={(e) => setRegulatoryOfficeForm({ ...regulatoryOfficeForm, jurisdiction: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="请输入管辖范围"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="level" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    监管等级
                  </label>
                  <select
                    id="level"
                    value={regulatoryOfficeForm.level}
                    onChange={(e) => setRegulatoryOfficeForm({ ...regulatoryOfficeForm, level: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    required
                  >
                    <option value="">请选择监管等级</option>
                    <option value="市">市级</option>
                    <option value="省">省级</option>
                    <option value="全国">全国</option>
                    <option value="国际">国际</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-4 rounded-lg font-medium hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform hover:-translate-y-1 shadow-lg hover:shadow-xl"
                >
                  提交监管所信息
                </button>
              </form>
              {loading && <div className="mt-4 text-blue-600">提交中...</div>}
              {error && <div className="mt-4 bg-red-100 text-red-700 p-3 rounded text-sm">错误: {error}</div>}
              {successMsg && <div className="mt-4 bg-blue-100 text-blue-800 p-3 rounded text-sm">{successMsg}</div>}
            </div>
          )}
        </main>

        {/* 页脚 */}
        <footer className="border-t border-gray-200 dark:border-gray-700 py-6 text-center text-gray-500 dark:text-gray-400 text-sm">
          能源管理系统 &copy; 2025 | 保护环境，绿色发展
        </footer>

      {/* 模态框 */}
      {showModal && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in"
          onClick={() => setShowModal(false)}
        >
          <div 
            className="bg-white dark:bg-gray-800 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-2xl font-semibold mb-6 text-center text-gray-800 dark:text-white">
              信息确认
            </h2>
            
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg mb-6 font-mono text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
              {modalData}
            </div>
            
            <button
              onClick={handleConfirmSubmit}
              className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white py-3 rounded-lg font-medium hover:from-green-600 hover:to-green-700 transition-all duration-300 transform hover:-translate-y-1 shadow-lg hover:shadow-xl"
            >
              确认提交
            </button>
          </div>
        </div>
      )}
    </div>
  );
}