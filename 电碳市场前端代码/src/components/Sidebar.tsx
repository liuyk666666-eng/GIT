import { useNavigate, useLocation } from 'react-router-dom';
import { useNavigation } from '../contexts/navigationContext';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { navItems, expandedItems, toggleExpand, isExpanded } = useNavigation();

  // 检查路径是否匹配
  const isActive = (path?: string) => {
    if (!path) return false;
    return location.pathname === path;
  };

  // 渲染导航项
  const renderNavItem = (item: any, level = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    
    return (
      <div key={item.id} className="w-full">
        <div 
          className={cn(
            'flex items-center justify-between py-3 px-4 rounded-lg cursor-pointer transition-all duration-200',
            isActive(item.path) 
              ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400' 
              : 'hover:bg-gray-100 dark:hover:bg-gray-800/50'
          )}
          onClick={() => {
            if (hasChildren) {
              toggleExpand(item.id);
            } else if (item.path) {
              navigate(item.path);
            }
          }}
        >
          <div className="flex items-center gap-3">
            <i className={`fa-solid ${item.icon || 'fa-circle'}`}></i>
            <span className={cn('text-sm font-medium', level > 0 ? 'text-gray-600 dark:text-gray-300' : 'text-gray-800 dark:text-gray-200')}>
              {item.name}
            </span>
          </div>
          
          {hasChildren && (
            <motion.div
              animate={{ rotate: isExpanded(item.id) ? 90 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <i className="fa-solid fa-chevron-right text-xs"></i>
            </motion.div>
          )}
        </div>
        
        {hasChildren && (
          <AnimatePresence>
            {isExpanded(item.id) && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="pl-6 pr-4 py-1 space-y-1">
                  {item.children.map((child: any) => renderNavItem(child, level + 1))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    );
  };

  return (
    <div className="hidden md:flex flex-col fixed left-0 top-0 h-full w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 shadow-sm p-4 z-10">
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-200 dark:border-gray-800">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white">电碳交易市场</h1>
        <button className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
          <i className="fa-solid fa-bell text-gray-600 dark:text-gray-400"></i>
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto pr-2 space-y-1">
        {navItems.map(item => renderNavItem(item))}
      </div>
      
      <div className="mt-auto pt-4 border-t border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
            <i className="fa-solid fa-user text-blue-600 dark:text-blue-400"></i>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-800 dark:text-gray-200">管理员</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">admin@example.com</p>
          </div>
        </div>
      </div>
    </div>
  );
}