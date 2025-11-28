import { createContext, useState, useContext, ReactNode } from 'react';

// 定义导航项类型
interface NavItem {
  id: string;
  name: string;
  icon?: string;
  path?: string;
  children?: NavItem[];
  width?: number; // 新增宽度属性
}

// 定义导航上下文类型
interface NavigationContextType {
  navItems: NavItem[];
  expandedItems: Set<string>;
  toggleExpand: (id: string) => void;
  isExpanded: (id: string) => boolean;
}

// 创建导航上下文
export const NavigationContext = createContext<NavigationContextType>({
  navItems: [],
  expandedItems: new Set(),
  toggleExpand: () => {},
  isExpanded: () => false
});

// 导航提供者组件
export const NavigationProvider = ({ children }: { children: ReactNode }) => {
  // 定义导航项
  const navItems: NavItem[] = [
    {
      id: 'overview',
      name: '数据总览',
      icon: 'fa-chart-line',
      path: '/'
    },
    {
      id: 'power-buyers',
      name: '购电企业',
      icon: 'fa-building',
      children: [
        {
          id: 'power-buyer-a',
          name: '企业A',
          path: '/power-buyers/a'
        },
        {
          id: 'power-buyer-b',
          name: '企业B',
          path: '/power-buyers/b'
        },
        {
          id: 'power-buyer-c',
          name: '企业C',
          path: '/power-buyers/c'
        }
      ]
    },
    {
      id: 'thermal-plants',
      name: '火力发电企业',
      icon: 'fa-industry',
      children: [
        {
          id: 'thermal-plant-a',
          name: '企业A',
          path: '/thermal-plants/a'
        },
        {
          id: 'thermal-plant-b',
          name: '企业B',
          path: '/thermal-plants/b'
        },
        {
          id: 'thermal-plant-c',
          name: '企业C',
          path: '/thermal-plants/c'
        },
        {
          id: 'thermal-plant-d',
          name: '企业D',
          path: '/thermal-plants/d'
        }
      ]
    },
    {
      id: 'wind-plants',
      name: '风力发电企业',
      icon: 'fa-wind',
      children: [
        {
          id: 'wind-plant-a',
          name: '企业A',
          path: '/wind-plants/a'
        },
        {
          id: 'wind-plant-b',
          name: '企业B',
          path: '/wind-plants/b'
        }
      ]
    },
    {
      id: 'pv-plants',
      name: '光伏发电企业',
      icon: 'fa-sun',
      children: [
        {
          id: 'pv-plant-a',
          name: '企业A',
          path: '/pv-plants/a'
        },
        {
          id: 'pv-plant-b',
          name: '企业B',
          path: '/pv-plants/b'
        }
      ]
    },
    {
    id: 'information-exchange',
    name: '信息交互',
    icon: 'fa-user-circle',
    width: 300, // 设置信息交互导航宽度
    children: [
      {
        id: 'market-participants',
        name: '市场参与方',
        icon: 'fa-users',
        width: 280, // 子菜单宽度
        children: [
          {
            id: 'register',
            name: '注册',
            path: '/information-exchange/market/register',
            width: 260
          },
          {
            id: 'sign',
            name: '上传数据',
            path: '/information-exchange/market/sign',
            width: 260
          }
        ]
      },
      {
        id: 'top-management',
        name: '最高管理方',
        icon: 'fa-user-shield',
        width: 280, // 子菜单宽度
        children: [
          {
            id: 'regulator',
            name: '注册管理',
            path: '/information-exchange/management/regulator',
            width: 260
          },
          {
            id: 'data-manager',
            name: '数据管理',
            path: '/information-exchange/management/data-manager',
            width: 260
          },
          {
            id: 'merkle',
            name: '上链追溯',
            path: '/information-exchange/management/merkle',
            width: 260
          }
        ]
      }
    ]
  }
  ];

  // 状态管理
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set([
    'power-buyers',
    'thermal-plants',
    'wind-plants',
    'pv-plants',
    'information-exchange'
  ]));

  // 切换展开状态
  const toggleExpand = (id: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  // 检查是否展开
  const isExpanded = (id: string) => {
    return expandedItems.has(id);
  };

  return (
    <NavigationContext.Provider value={{ navItems, expandedItems, toggleExpand, isExpanded }}>
      {children}
    </NavigationContext.Provider>
  );
};

// 自定义钩子，便于使用导航上下文
export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
};