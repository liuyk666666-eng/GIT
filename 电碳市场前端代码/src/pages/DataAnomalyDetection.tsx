import React, { useState } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer, Cell 
} from 'recharts';
import { systemData } from '../data/systemData';
import { cn } from '@/lib/utils';

export default function DataAnomalyDetection() {
  const [normalDataHour, setNormalDataHour] = useState(12);
  const [abnormalDataHour, setAbnormalDataHour] = useState(12);

  // 正常数据图表数据
  const normalData = Array(24).fill(0).map((_, hour) => {
    return {
      hour,
      actual: systemData.e1_actual_demand[hour],
      predicted: systemData.e1_predicted_demand[hour]
    };
  });

  // 异常数据图表数据 - 修改异常点位置为5h,12h,18h
  const abnormalData = Array(24).fill(0).map((_, hour) => {
   return {
      hour,
      actual: systemData.e2_predicted_demand[hour],  // 交换数据：真实数据使用预测数据
      predicted: systemData.e2_actual_demand[hour],  // 交换数据：预测数据使用真实数据
      isAnomaly: [5, 12, 18].includes(hour)
    };
  });

  // 格式化数字
  const formatNumber = (num: number) => {
    return Math.round(num * 100) / 100;
  };

  // 自定义异常点渲染
  const CustomizedDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (payload.isAnomaly) {
      return (
        <svg x={cx - 8} y={cy - 8} width={16} height={16} viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="7" fill="#ef4444" stroke="#ffffff" strokeWidth={2} />
        </svg>
      );
    }
    return <circle cx={cx} cy={cy} r={4} fill="#60a5fa" />;
  };

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">数据异常检测</h2>
      
      {/* 正常数据对比图 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
        <h3 className="text-xl font-semibold mb-4">正常数据对比</h3>
        
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={normalData}
              margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="hour" 
                label={{ value: '时间(h)', position: 'insideBottom', offset: -15 }} 
                tickFormatter={(hour) => `${hour}h`}
              />
              <YAxis 
                label={{ value: '需电量(MW)', angle: -90, position: 'insideLeft' }} 
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                  borderRadius: '8px', 
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }} 
              />
              <Legend verticalAlign="top" height={36} />
              
              <Line 
                type="monotone" 
                dataKey="actual" 
                name="实际耗电量" 
                stroke="#10b981" 
                strokeWidth={2}
                dot={{ r: 4 }}
              />
              
              <Line 
                type="monotone" 
                dataKey="predicted" 
                name="预测耗电量" 
                stroke="#3b82f6" 
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        
        {/* 预测值和实际值的差值卡片 */}
        <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <h4 className="text-md font-medium mb-2">预测误差分析</h4>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">时间点</p>
              <p className="text-lg font-semibold text-blue-600 dark:text-blue-400">{normalDataHour}h</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">实际值</p>
              <p className="text-lg font-semibold">{formatNumber(systemData.e1_actual_demand[normalDataHour])} MW</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">预测值</p>
              <p className="text-lg font-semibold">{formatNumber(systemData.e1_predicted_demand[normalDataHour])} MW</p>
            </div>
            <div>
                 <p className="text-sm text-gray-500 dark:text-gray-400">误差值</p>
                 <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                   {formatNumber(systemData.e1_prediction_errors[normalDataHour])}%
                 </p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">误差类型</p>
              <p className="text-lg font-semibold text-green-600 dark:text-green-400">正常</p>
            </div>
          </div>
        </div>
        
        {/* 时间点选择模块 */}
        <div className="mt-4">
          <h4 className="text-md font-medium mb-2">选择时间点</h4>
          
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="0"
              max="23"
              value={normalDataHour}
              onChange={(e) => setNormalDataHour(Number(e.target.value))}
              className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-600 dark:accent-blue-500"
            />
            
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">0h</span>
              <span className="text-sm font-medium min-w-[40px] text-center">{normalDataHour}h</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">23h</span>
            </div>
          </div>
        </div>
      </div>

      {/* 异常数据对比图 - 将实际耗电量和预测耗电量的标识对换 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
        <h3 className="text-xl font-semibold mb-4">异常数据对比</h3>
        
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={abnormalData}
              margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="hour" 
                label={{ value: '时间(h)', position: 'insideBottom', offset: -15 }} 
                tickFormatter={(hour) => `${hour}h`}
              />
              <YAxis 
                label={{ value: '需电量(MW)', angle: -90, position: 'insideLeft' }} 
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                  borderRadius: '8px', 
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }} 
              />
              <Legend verticalAlign="top" height={36} />
              
               {/* 将两条曲线的标识对调回来，并交换数据 */}
               <Line 
                 type="monotone" 
                 dataKey="actual" 
                 name="实际耗电量" 
                 stroke="#10b981" 
                 strokeWidth={2}
                 dot={{ r: 4 }}
               />
               
               <Line 
                 type="monotone" 
                 dataKey="predicted" 
                 name="预测耗电量" 
                 stroke="#3b82f6" 
                 strokeWidth={2}
                 strokeDasharray="5 5"
                 dot={{ r: 4 }}
               />
            </LineChart>
          </ResponsiveContainer>
        </div>
        
        {/* 异常点标记说明 */}
        <div className="flex items-center mt-2 text-sm text-gray-600 dark:text-gray-400">
          <div className="w-4 h-4 rounded-full bg-red-500 border-2 border-white mr-2"></div>
          <span>红色圆点表示异常数据点</span>
        </div>
        
        {/* 预测值和实际值的差值卡片 */}
        <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
          <h4 className="text-md font-medium mb-2">预测误差分析</h4>
          <div className="grid grid-cols-3 gap-4">
            <div>
                 <p className="text-sm text-gray-500 dark:text-gray-400">时间点</p>
                 <p className="text-lg font-semibold text-blue-600 dark:text-blue-400">{abnormalDataHour}h</p>
               </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">实际值</p>
              <p className="text-lg font-semibold">{formatNumber(systemData.e2_actual_demand[abnormalDataHour])} MW</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">预测值</p>
              <p className="text-lg font-semibold">{formatNumber(systemData.e2_predicted_demand[abnormalDataHour])} MW</p>
            </div>
            <div>
                 <p className="text-sm text-gray-500 dark:text-gray-400">误差值</p>
                 <p className={`text-lg font-semibold ${[5, 12, 18].includes(abnormalDataHour) ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                   {formatNumber(systemData.e2_prediction_errors[abnormalDataHour])}%
                 </p>
            </div>
            <div>
                 <p className="text-sm text-gray-500 dark:text-gray-400">误差类型</p>
                 <p className={`text-lg font-semibold ${[5, 12, 18].includes(abnormalDataHour) ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                   {[5, 12, 18].includes(abnormalDataHour) ? '异常' : '正常'}
                 </p>
            </div>
          </div>
        </div>
        
        {/* 时间点选择模块 */}
        <div className="mt-4">
          <h4 className="text-md font-medium mb-2">选择时间点</h4>
          
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="0"
              max="23"
              value={abnormalDataHour}
              onChange={(e) => setAbnormalDataHour(Number(e.target.value))}
              className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-red-600 dark:accent-red-500"
            />
            
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">0h</span>
              <span className="text-sm font-medium min-w-[40px] text-center">{abnormalDataHour}h</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">23h</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}