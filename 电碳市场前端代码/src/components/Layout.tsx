import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { NavigationProvider } from '../contexts/navigationContext';
import { useTheme } from '../hooks/useTheme';

export default function Layout() {
  const { theme, toggleTheme } = useTheme();
  
  return (
    <NavigationProvider>
      <div className={`min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors duration-200`}>
        <div className="flex flex-col md:flex-row">
          <Sidebar />
          
          <main className="w-full md:ml-64 p-4 md:p-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">
                基于浙江省<span className="text-blue-600 dark:text-blue-400">电碳市场运行现状的</span>仿真推演平台
              </h2>
              <button 
                onClick={toggleTheme} 
                className="p-2 rounded-full bg-white dark:bg-gray-800 shadow-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                {theme === 'light' ? (
                  <i className="fa-solid fa-moon text-gray-600"></i>
                ) : (
                  <i className="fa-solid fa-sun text-yellow-400"></i>
                )}
              </button>
            </div>
            
            <Outlet />
          </main>
        </div>
      </div>
    </NavigationProvider>
  );
}