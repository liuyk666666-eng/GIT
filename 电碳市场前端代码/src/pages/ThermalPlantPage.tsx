import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, Cell, ComposedChart, LabelList 
} from 'recharts';
import { systemData } from '../data/systemData';
import { useParams } from 'react-router-dom';
import { cn } from '@/lib/utils';

type CompanyType = 'a' | 'b' | 'c' | 'd';

export default function ThermalPlantPage() {
  const params = useParams();
  const company = params.company as CompanyType;
  const companyIndex = company === 'a' ? 0 : company === 'b' ? 1 : company === 'c' ? 2 : 3;
  
  const [selectedHour, setSelectedHour] = useState(12);

  // 电力市场数据
  const powerMarketData = useMemo(() => {
    return Array(24).fill(0).map((_, hour) => {
      return {
        hour,
        power: systemData.thermal_power[companyIndex][hour],
        priceE: systemData.prices_e[hour]
      };
    });
  }, [companyIndex]);

  // 碳排放市场数据
  const carbonMarketData = useMemo(() => {
    return Array(24).fill(0).map((_, hour) => {
      const rec = systemData.thermal_rec[companyIndex][hour] * 0.8;
      const ccer = systemData.thermal_ccer[companyIndex][hour];
      const netCarbon = systemData.thermal_netcarbon[companyIndex][hour];
      return {
        hour,
        totalCarbon: rec + ccer + netCarbon
      };
    });
  }, [companyIndex]);

  // 计算碳排放构成数据
  const calculateCarbonComposition = (hour: number) => {
    const rec = systemData.thermal_rec[companyIndex][hour] * 0.8;
    const ccer = systemData.thermal_ccer[companyIndex][hour];
    const netCarbon = systemData.thermal_netcarbon[companyIndex][hour];
    
    return [
      { name: 'REC', value: rec, color: '#60a5fa' },
      { name: 'CCER', value: ccer, color: '#8b5cf6' },
      { name: '碳排放权', value: netCarbon, color: '#ec4899' }
     ].filter(item => Math.abs(item.value) > 0.001 && !(item.name === '碳排放权' && item.value < 0));
  };

  // 计算企业总收入
  const calculateTotalRevenue = () => {
    let totalPowerRevenue = 0;
    let totalCarbonExpense = 0;
    
    for (let hour = 0; hour < 24; hour++) {
      // 电力收入
      totalPowerRevenue += systemData.prices_e[hour] * systemData.thermal_power[companyIndex][hour];
      
      // 碳排放开销
      totalCarbonExpense += systemData.prices_rec[hour] * systemData.thermal_rec[companyIndex][hour] + 
                            systemData.prices_ccer[hour] * systemData.thermal_ccer[companyIndex][hour] + 
                            systemData.prices_c[hour] * systemData.thermal_netcarbon[companyIndex][hour];
    }
    
    return {
      totalPowerRevenue,
      totalCarbonExpense,
      totalRevenue: totalPowerRevenue - totalCarbonExpense
    };
  };

  // 当前选中时间点的数据
  const carbonCompositionData = calculateCarbonComposition(selectedHour);
  const totalRevenue = calculateTotalRevenue();

  // 格式化数字
  const formatNumber = (num: number) => {
    return Math.round(num * 100) / 100;
  };

  // 获取企业名称
  const getCompanyName = () => {
    return `火力发电企业-${company.toUpperCase()}`;
  };

  // 获取颜色样式，根据正值或负值
  const getValueColor = (value: number) => {
    if (value > 0) return 'text-green-600 dark:text-green-400';
    if (value < 0) return 'text-red-600 dark:text-red-400';
    return 'text-gray-600 dark:text-gray-400';
  };

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">{getCompanyName()} 最优投标策略</h2>
      
      {/* 电力市场部分 */}
      <div className="space-y-6">
        <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300">电力市场</h3>
        
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
          <h4 className="text-lg font-medium mb-4">火力发电图表</h4>
          
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={powerMarketData}
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="hour" 
                  label={{ value: '时间(h)', position: 'insideBottom', offset: -15 }} 
                  tickFormatter={(hour) => `${hour}h`}
                />
                <YAxis 
                  yAxisId="left" 
                  label={{ value: '电量(MW)', angle: -90, position: 'insideLeft' }} 
                />
                <YAxis 
                  yAxisId="right" 
                  orientation="right" 
                  label={{ value: '电力价格(元/MWh)', angle: 90, position: 'insideRight' }} 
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
                
                <Bar 
                  yAxisId="left" 
                  dataKey="power" 
                  name="发电量(MW)" 
                  fill="#60a5fa" 
                   radius={[4, 4, 0, 0]}
                 >
                 </Bar>
                
                <Line 
                  yAxisId="right" 
                  type="monotone" 
                  dataKey="priceE" 
                  name="普通电力价格(元/MWh)" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 碳排放市场部分 */}
      <div className="space-y-6">
        <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300">碳排放市场</h3>
        
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
          <h4 className="text-lg font-medium mb-4">碳排放量交易预测图</h4>
          
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={carbonMarketData}
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="hour" 
                  label={{ value: '时间(h)', position: 'insideBottom', offset: -15 }} 
                  tickFormatter={(hour) => `${hour}h`}
                />
                <YAxis 
                  label={{ value: '碳配额出售/碳减排购买', angle: -90, position: 'insideLeft' }} 
                />
                <Tooltip 
                  formatter={(value) => [`${formatNumber(value as number)} 吨`, '碳排放抵扣']}
                  contentStyle={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                    borderRadius: '8px', 
                    border: '1px solid #e5e7eb' 
                  }}
                />
                
                <Bar 
                  dataKey="totalCarbon" 
                  name="碳排放抵扣(吨)" 
                  fill="#ec4899" 
                   radius={[4, 4, 0, 0]}
                 >
                 </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 碳排放量交易构成扇形图 */}
          <div className="col-span-1 bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
            <h4 className="text-lg font-medium mb-4">碳排放量交易构成图</h4>
            
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={carbonCompositionData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {carbonCompositionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                  <Tooltip 
                    formatter={(value) => [`${formatNumber(value as number)} 吨`, '']}
                    contentStyle={{ 
                      backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                      borderRadius: '8px', 
                      border: '1px solid #e5e7eb' 
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
           </div>

           {/* 碳排放构成占比输出栏 */}
           <div className="col-span-2 space-y-4">
             <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
               <h5 className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-3">抵押碳排放构成占比</h5>
               
               <div className="space-y-3">
                 {carbonCompositionData.map((item, index) => {
                   const total = carbonCompositionData.reduce((sum, entry) => sum + entry.value, 0);
                   const percentage = total > 0 ? (item.value / total) * 100 : 0;
                   
                   return (
                     <div key={index} className="flex items-center justify-between">
                       <div className="flex items-center">
                         <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: item.color }}></div>
                         <span className="text-sm font-medium">{item.name}</span>
                       </div>
                       <div className="flex items-center">
                         <span className="text-sm font-bold">{formatNumber(item.value)} 吨</span>
                         <span className="mx-2 text-gray-400">|</span>
                         <span className="text-sm text-gray-600 dark:text-gray-400">{percentage.toFixed(1)}%</span>
                       </div>
                     </div>
                   );
                 })}
               </div>
             </div>

             {/* 电力交易价格数据显示栏 */}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
                 <h5 className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-2">电力生产</h5>
                 <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                   {formatNumber(systemData.thermal_power[companyIndex][selectedHour])} MW
                 </p>
                 <p className="text-sm font-medium mt-2 text-green-600 dark:text-green-400">
                   盈利: {formatNumber(systemData.prices_e[selectedHour] * systemData.thermal_power[companyIndex][selectedHour])} 元
                 </p>
               </div>
               
               <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
                 <h5 className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-2">时段收支</h5>
                 <p className={`text-2xl font-bold ${getValueColor(systemData.prices_e[selectedHour] * systemData.thermal_power[companyIndex][selectedHour] - 
                   (systemData.prices_rec[selectedHour] * systemData.thermal_rec[companyIndex][selectedHour] + 
                    systemData.prices_ccer[selectedHour] * systemData.thermal_ccer[companyIndex][selectedHour] + 
                    systemData.prices_c[selectedHour] * systemData.thermal_netcarbon[companyIndex][selectedHour]))}`}>
                   {formatNumber(systemData.prices_e[selectedHour] * systemData.thermal_power[companyIndex][selectedHour] - 
                   (systemData.prices_rec[selectedHour] * systemData.thermal_rec[companyIndex][selectedHour] + 
                    systemData.prices_ccer[selectedHour] * systemData.thermal_ccer[companyIndex][selectedHour] + 
                    systemData.prices_c[selectedHour] * systemData.thermal_netcarbon[companyIndex][selectedHour]))} 元
                 </p>
                 <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                   当前时间: {selectedHour}h
                 </p>
               </div>
             </div>
             
             <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
               <h5 className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-3">碳排放支出明细</h5>
               <div className="grid grid-cols-3 gap-3">
                 <div>
                   <p className="text-sm text-gray-600 dark:text-gray-400">REC</p>
                   <p className={`text-lg font-semibold ${getValueColor(systemData.prices_rec[selectedHour] * systemData.thermal_rec[companyIndex][selectedHour])}`}>
                     {formatNumber(systemData.prices_rec[selectedHour] * systemData.thermal_rec[companyIndex][selectedHour])} 元
                   </p>
                 </div>
                 <div>
                   <p className="text-sm text-gray-600 dark:text-gray-400">CCER</p>
                   <p className={`text-lg font-semibold ${getValueColor(systemData.prices_ccer[selectedHour] * systemData.thermal_ccer[companyIndex][selectedHour])}`}>
                     {formatNumber(systemData.prices_ccer[selectedHour] * systemData.thermal_ccer[companyIndex][selectedHour])} 元
                   </p>
                 </div>
                 <div>
                   <p className="text-sm text-gray-600 dark:text-gray-400">碳排放权</p>
                   <p className={`text-lg font-semibold ${getValueColor(systemData.prices_c[selectedHour] * systemData.thermal_netcarbon[companyIndex][selectedHour])}`}>
                     {formatNumber(systemData.prices_c[selectedHour] * systemData.thermal_netcarbon[companyIndex][selectedHour])} 元
                   </p>
                 </div>
               </div>
             </div>
           </div>
         </div>

        {/* 时间点选择模块 */}
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-4 border border-gray-200 dark:border-gray-800">
          <h4 className="text-md font-medium mb-2">时间选择</h4>
          
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="0"
              max="23"
              value={selectedHour}
              onChange={(e) => setSelectedHour(Number(e.target.value))}
              className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-pink-600 dark:accent-pink-500"
            />
            
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">0h</span>
              <span className="text-sm font-medium min-w-[40px] text-center">{selectedHour}h</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">23h</span>
            </div>
          </div>
        </div>
      </div>

      {/* 企业总收入显示栏 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
        <h3 className="text-lg font-semibold mb-4">企业总收入</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-5 rounded-lg bg-blue-50 dark:bg-blue-900/20">
            <h4 className="text-gray-500 dark:text-gray-400 text-sm mb-1">企业总售电收入</h4>
            <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {formatNumber(totalRevenue.totalPowerRevenue)} 元
            </p>
          </div>
          
          <div className="p-5 rounded-lg bg-pink-50 dark:bg-pink-900/20">
            <h4 className="text-gray-500 dark:text-gray-400 text-sm mb-1">企业总碳排放额开支</h4>
            <p className={`text-3xl font-bold ${getValueColor(-totalRevenue.totalCarbonExpense)}`}>
              {formatNumber(totalRevenue.totalCarbonExpense)} 元
            </p>
          </div>
          
          <div className="p-5 rounded-lg bg-gray-50 dark:bg-gray-800">
            <h4 className="text-gray-500 dark:text-gray-400 text-sm mb-1">企业总收入</h4>
            <p className={`text-3xl font-bold ${getValueColor(totalRevenue.totalRevenue)}`}>
              {formatNumber(totalRevenue.totalRevenue)} 元
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}