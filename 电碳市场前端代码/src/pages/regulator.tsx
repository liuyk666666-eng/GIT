import { useState, useCallback, useEffect } from 'react';
import { listRegisteredUsers, listRegistrationRequests, approveRegistration } from '@/lib/api';
import { cn } from '@/lib/utils';

type UserType = '发电厂' | '碳交易所' | '监管所';

interface User {
  name: string;
  type: UserType;
  fields: Record<string, string>;
}

interface RegisteredUser extends User {
  did: string;
  publicKey: string;
}

interface RegistrationRequest {
  file_name: string;
  content: any;
}

export default function Regulator() {
  const [currentPage, setCurrentPage] = useState<'registered-users' | 'registration-requests'>('registered-users');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState('');

  const [registeredUsers, setRegisteredUsers] = useState<Record<UserType, RegisteredUser[]>>({ '发电厂': [], '碳交易所': [], '监管所': [] });

  const [registrationRequests, setRegistrationRequests] = useState<RegistrationRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // 生成DID
  // Mapping helpers
  const ptToLabel: Record<string, UserType> = {
    power_plant: '发电厂',
    carbon_exchange: '碳交易所',
    regulator: '监管所'
  };

  // Approve via backend
  const handleApprove = useCallback(async (file_name: string) => {
    try {
      // call backend approve endpoint
      const data = await approveRegistration(file_name);
      
      // data: { success, did, public_key_pem, private_key_pem, user_info }
      const did = data.did;
      const publicKey = data.public_key_pem;
      const privateKey = data.private_key_pem;
      const didFilePath = `/DID/file/${did.replace(':', '_')}.json`;
      const display = `\n用户名称: ${data.user_info.name}\n用户类型: ${data.user_info.type}\n生成的DID: ${did}\n生成的公钥: ${publicKey}\n生成的私钥: ${privateKey}\n用户DID文件存放路径: ${didFilePath}\n\n注意：请妥善保存私钥，一旦丢失将无法恢复！`;
      setModalData(display);
      setModalOpen(true);

      // 从请求列表中移除
      setRegistrationRequests(prev => prev.filter(r => r.file_name !== file_name));

      // 添加到注册用户集合（或重新拉取）
      try {
        const usersResp = await listRegisteredUsers();
        if (usersResp && usersResp.success) {
          const usersList: any[] = usersResp.users || [];
          const grouped: Record<UserType, RegisteredUser[]> = { '发电厂': [], '碳交易所': [], '监管所': [] };
          usersList.forEach(u => {
            const t = ptToLabel[u.participant_type] || '发电厂';
            grouped[t] = grouped[t] || [];
            grouped[t].push({ name: u.name, type: t, fields: { '注册时间': u.registration_date || '' }, did: u.did, publicKey: u.public_key });
          });
          setRegisteredUsers(grouped);
        }
      } catch (e) {
        // fallback to local append
        setRegisteredUsers(prev => {
          const typeMap = { 'power_plant': '发电厂', 'carbon_exchange': '碳交易所', 'regulator': '监管所' } as Record<string, UserType>;
          const tLabel = typeMap[data.user_info.type] || '发电厂';
          const newEntry: RegisteredUser = { name: data.user_info.name, type: tLabel, fields: {}, did: did, publicKey: publicKey };
          const next = { ...prev };
          next[tLabel] = (next[tLabel] || []).concat(newEntry);
          return next;
        });
      }
    } catch (err) {
      console.error(err);
      alert('审批请求失败');
    }
  }, []);

  

  const groupedRequests = () => {
    const grouped: Record<UserType, any[]> = { '发电厂': [], '碳交易所': [], '监管所': [] };
    registrationRequests.forEach(r => {
      const c = r.content || {};
      const label = c.type === 'carbon_exchange' ? '碳交易所' : c.type === 'regulator' ? '监管所' : '发电厂';
      grouped[label] = grouped[label] || [];
      grouped[label].push(mapRequestToCard(r));
    });
    return grouped;
  };

  const mapRequestToCard = useCallback((req: RegistrationRequest) => {
    const c = req.content || {};
    let typeLabel: UserType = '发电厂';
    if (c.type === 'power_plant') typeLabel = '发电厂';
    if (c.type === 'carbon_exchange') typeLabel = '碳交易所';
    if (c.type === 'regulator') typeLabel = '监管所';
    let fields: Record<string, string> = {};
    if (c.type === 'power_plant') {
      fields = { '发电产量': c.power_capacity ? `${c.power_capacity} MW` : '', '发电方式': c.energy_type || '' };
    } else if (c.type === 'carbon_exchange') {
      fields = { '交易所编号': c.exchange_license || '', '管辖范围': c.region || '' };
    } else if (c.type === 'regulator') {
      fields = { '管辖范围': c.jurisdiction || '', '等级': c.regulatory_level || '' };
    }
    return {
      name: c.name || req.file_name,
      type: typeLabel,
      fields,
      onApprove: () => handleApprove(req.file_name)
    };
  }, [handleApprove]);

  // Load registered users and pending registration requests
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoadingUsers(true);
      setLoadingRequests(true);
      try {
        const usersResp = await listRegisteredUsers();
        if (mounted && usersResp && usersResp.success) {
          const usersList: any[] = usersResp.users || [];
          const grouped: Record<UserType, RegisteredUser[]> = { '发电厂': [], '碳交易所': [], '监管所': [] };
          usersList.forEach(u => {
            const t = ptToLabel[u.participant_type] || '发电厂';
            grouped[t] = grouped[t] || [];
            grouped[t].push({ name: u.name, type: t, fields: { '注册时间': u.registration_date || '' }, did: u.did, publicKey: u.public_key });
          });
          setRegisteredUsers(grouped);
        }
      } catch (e) {
        console.error('加载注册用户失败', e);
      } finally {
        setLoadingUsers(false);
      }

      try {
        const reqResp = await listRegistrationRequests();
        if (mounted && reqResp && reqResp.success) {
          const reqs = reqResp.requests || [];
          setRegistrationRequests(reqs.map((r: any) => ({ file_name: r.file_name, content: r.content })));
        }
      } catch (e) {
        console.error('加载申请列表失败', e);
      } finally {
        setLoadingRequests(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  // 用户卡片组件
  const UserCard = ({ user, showApprove = false }: { user: any; showApprove?: boolean }) => (
    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-5 shadow-sm hover:shadow-md transition-all duration-300 border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-blue-600 dark:text-blue-400 mb-3">{user.name}</h3>
      
      <div className="space-y-2">
        {Object.entries(user.fields).map(([key, value]) => (
          <div key={key} className="flex">
            <span className="font-medium text-gray-700 dark:text-gray-300 min-w-[100px]">{key}:</span>
            <span className="text-gray-600 dark:text-gray-400 flex-1">{String(value)}</span>
          </div>
        ))}
        
        {'did' in user && (
          <>
            <div className="flex">
              <span className="font-medium text-gray-700 dark:text-gray-300 min-w-[100px]">DID:</span>
              <span className="text-gray-600 dark:text-gray-400 flex-1 font-mono text-sm">{user.did}</span>
            </div>
            <div className="flex">
              <span className="font-medium text-gray-700 dark:text-gray-300 min-w-[100px]">公钥:</span>
              <span className="text-gray-600 dark:text-gray-400 flex-1 font-mono text-sm break-all">{user.publicKey}</span>
            </div>
          </>
        )}
      </div>
      
      {showApprove && (
        <button
          onClick={user.onApprove}
          className="w-full mt-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white py-2 px-4 rounded-lg font-medium hover:from-green-600 hover:to-emerald-700 transition-all duration-200 shadow-sm hover:shadow-md"
        >
          批准注册
        </button>
      )}
    </div>
  );

  // 用户分类区域组件
  const UserSection = ({ 
    title, 
    users, 
    showApprove = false 
  }: { 
    title: string; 
    users: any[]; 
    showApprove?: boolean;
  }) => (
    <div className="mb-8">
      <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
        {title}
      </h3>
      
      {users.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {users.map((user, index) => (
            <UserCard 
              key={`${user.type}-${index}`} 
              user={user} 
              showApprove={showApprove} 
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          暂无数据
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-100 dark:from-gray-900 dark:to-blue-900/20 p-4">
        {/* Header */}
        <header className="bg-gradient-to-r from-gray-800 to-blue-600 text-white p-6 text-center">
          <h1 className="text-2xl md:text-3xl font-bold mb-2">用户注册管理系统</h1>
          <p className="text-blue-100 dark:text-blue-200">管理发电厂、碳交易所和监管所用户注册</p>
        </header>

        {/* Navigation */}
        <nav className="flex bg-gray-700 dark:bg-gray-800">
          <button
            className={cn(
              "flex-1 py-4 text-white font-medium transition-all duration-200",
              currentPage === 'registered-users' 
                ? "bg-blue-500 dark:bg-blue-600" 
                : "hover:bg-gray-600 dark:hover:bg-gray-700"
            )}
            onClick={() => setCurrentPage('registered-users')}
          >
            现有注册用户
          </button>
          <button
            className={cn(
              "flex-1 py-4 text-white font-medium transition-all duration-200",
              currentPage === 'registration-requests' 
                ? "bg-blue-500 dark:bg-blue-600" 
                : "hover:bg-gray-600 dark:hover:bg-gray-700"
            )}
            onClick={() => setCurrentPage('registration-requests')}
          >
            申请注册
          </button>
        </nav>

        {/* Main Content */}
        <main className="p-6">
          {/* 现有注册用户页面 */}
          {currentPage === 'registered-users' && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-2">现有注册用户</h2>
                <p className="text-gray-600 dark:text-gray-400">以下是已注册的用户信息，包含DID和公钥</p>
              </div>

              {loadingUsers ? (
                <div className="text-center py-8">加载中...</div>
              ) : (
                Object.entries(registeredUsers).map(([type, users]) => (
                  <UserSection key={type} title={`${type}用户`} users={users} />
                ))
              )}
            </div>
          )}

          {/* 申请注册页面 */}
          {currentPage === 'registration-requests' && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-2">申请注册用户</h2>
                <p className="text-gray-600 dark:text-gray-400">以下是待批准的注册申请，点击批准按钮完成注册</p>
              </div>

              {loadingRequests ? (
                <div className="text-center py-8">加载中...</div>
              ) : (
                Object.entries(groupedRequests()).map(([type, users]) => (
                  <UserSection key={type} title={`${type}申请`} users={users} showApprove={true} />
                ))
              )}
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="text-center py-4 text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-gray-800 text-sm">
          能源管理系统 &copy; 2025 | 保护环境，绿色发展
        </footer>

      {/* Modal */}
      {modalOpen && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fadeIn"
          onClick={() => setModalOpen(false)}
        >
          <div 
            className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6 animate-scaleIn"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4 text-center">
              注册批准成功
            </h2>
            
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg mb-4 max-h-60 overflow-y-auto">
              <pre className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-mono">
                {modalData}
              </pre>
            </div>
            
            <button
              onClick={() => setModalOpen(false)}
              className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:from-blue-600 hover:to-blue-700 transition-all duration-200"
            >
              确认
            </button>
          </div>
        </div>
      )}
    </div>
  );
}