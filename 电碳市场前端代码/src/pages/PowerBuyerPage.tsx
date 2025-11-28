import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, Cell, ComposedChart, LabelList 
} from 'recharts';
import { systemData } from '../data/systemData';
import { useParams } from 'react-router-dom';
import { cn } from '@/lib/utils';

type CompanyType = 'a' | 'b' | 'c';

export default function PowerBuyerPage() {
  const params = useParams();
  const company = params.company as CompanyType;
  const companyIndex = company === 'a' ? 0 : company === 'b' ? 1 : 2;
  
  const [powerMarketHour, setPowerMarketHour] = useState(12);
  const [carbonMarketHour, setCarbonMarketHour] = useState(12);

  // 电力市场数据
  const powerMarketData = useMemo(() => {
    return Array(24).fill(0).map((_, hour) => {
      return {
        hour,
        totalPower: systemData.user_total_power[companyIndex][hour],
        priceE: systemData.prices_e[hour],
        priceGP: systemData.prices_GP[hour]
      };
    });
  }, [companyIndex]);

  // 碳排放市场数据
  const carbonMarketData = useMemo(() => {
    return Array(24).fill(0).map((_, hour) => {
      const rec = systemData.user_rec[companyIndex][hour] * 0.7;
      const ccer = systemData.user_ccer[companyIndex][hour];
      const fco = systemData.user_Fco[companyIndex][hour];
      return {
        hour,
        totalCarbon: rec + ccer + fco
      };
    });
  }, [companyIndex]);

  // 计算电力构成数据
  const calculatePowerComposition = (hour: number) => {
    const totalPower = systemData.user_total_power[companyIndex][hour];
    const greenPower = systemData.user_green_power[companyIndex][hour];
    const regularPower = totalPower - greenPower;
    
    return [
      { name: '普通电力', value: regularPower, color: '#3b82f6' },
      { name: '绿色电力', value: greenPower, color: '#10b981' }
    ];
  };

  // 计算碳排放构成数据
  const calculateCarbonComposition = (hour: number) => {
    const rec = systemData.user_rec[companyIndex][hour] * 0.7;
    const ccer = systemData.user_ccer[companyIndex][hour];
    const fco = systemData.user_Fco[companyIndex][hour];
    
    return [
      { name: 'REC', value: rec, color: '#60a5fa' },
      { name: 'CCER', value: ccer, color: '#8b5cf6' },
      { name: '碳排放权', value: fco, color: '#ec4899' }
    ].filter(item => item.value > 0);
  };

  // 计算企业总开销
  const calculateTotalExpenses = () => {
    let totalPowerExpense = 0;
    let totalCarbonExpense = 0;
    
    for (let hour = 0; hour < 24; hour++) {
      const totalPower = systemData.user_total_power[companyIndex][hour];
      const greenPower = systemData.user_green_power[companyIndex][hour];
      const regularPower = totalPower - greenPower;
      
      // 电力开销
      totalPowerExpense += systemData.prices_e[hour] * regularPower + systemData.prices_e[hour] * greenPower;
      
      // 碳排放开销
      totalCarbonExpense += systemData.prices_rec[hour] * systemData.user_rec[companyIndex][hour] + 
                            systemData.prices_ccer[hour] * systemData.user_ccer[companyIndex][hour] + 
                            systemData.prices_c[hour] * systemData.user_Fco[companyIndex][hour];
    }
    
    return {
      totalPowerExpense,
      totalCarbonExpense,
      totalExpense: totalPowerExpense + totalCarbonExpense
    };
  };

  // 当前选中时间点的数据
  const powerCompositionData = calculatePowerComposition(powerMarketHour);
  const carbonCompositionData = calculateCarbonComposition(carbonMarketHour);
  const totalExpenses = calculateTotalExpenses();

  // 格式化数字
  const formatNumber = (num: number) => {
    return Math.round(num * 100) / 100;
  };

  // 获取企业名称
  const getCompanyName = () => {
    return `购电企业-${company.toUpperCase()}`;
  };

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">{getCompanyName()} 最优投标策略</h2>
      
      {/* 电力市场部分 */}
      <div className="space-y-6">
        <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300">电力市场</h3>
        
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
          <h4 className="text-lg font-medium mb-4">电力/电价复合图表</h4>
          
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
                  label={{ value: '交易电量(MW)', angle: -90, position: 'insideLeft' }} 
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
                  dataKey="totalPower" 
                  name="交易电量(MW)" 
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
                
                <Line 
                  yAxisId="right" 
                  type="monotone" 
                  dataKey="priceGP" 
                  name="绿色电力价格(元/MWh)" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 交易电力构成扇形图 */}
          <div className="col-span-1 bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
            <h4 className="text-lg font-medium mb-4">交易电力构成图</h4>
            
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={powerCompositionData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {powerCompositionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                  <Tooltip 
                    formatter={(value) => [`${formatNumber(value as number)} MW`, '电量']}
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

         {/* 电力构成占比输出栏 */}
         <div className="col-span-2 space-y-4">
           <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
             <h5 className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-3">电力构成占比</h5>
             
             <div className="space-y-3">
               {powerCompositionData.map((item, index) => {
                 const total = powerCompositionData.reduce((sum, entry) => sum + entry.value, 0);
                 const percentage = total > 0 ? (item.value / total) * 100 : 0;
                 
                 return (
                   <div key={index} className="flex items-center justify-between">
                     <div className="flex items-center">
                       <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: item.color }}></div>
                       <span className="text-sm font-medium">{item.name}</span>
                     </div>
                     <div className="flex items-center">
                       <span className="text-sm font-bold">{formatNumber(item.value)} MW</span>
                       <span className="mx-2 text-gray-400">|</span>
                       <span className="text-sm text-gray-600 dark:text-gray-400">{percentage.toFixed(1)}%</span>
                     </div>
                   </div>
                 );
               })}
             </div>
           </div>

           {/* 价格数据显示栏 */}
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
             <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
               <h5 className="text-gray-500 dark:text-gray-400 text-sm mb-1">普通电力价格</h5>
               <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                 {formatNumber(systemData.prices_e[powerMarketHour])} 元/MWh
               </p>
             </div>
             
             <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
               <h5 className="text-gray-500 dark:text-gray-400 text-sm mb-1">绿色电力价格</h5>
               <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                 {formatNumber(systemData.prices_GP[powerMarketHour])} 元/MWh
               </p>
             </div>
             
             <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
               <h5 className="text-gray-500 dark:text-gray-400 text-sm mb-1">当前时间</h5>
               <p className="text-2xl font-bold text-gray-800 dark:text-gray-200">
                 {powerMarketHour}h
               </p>
             </div>
           </div>

           {/* 增加显示购买普通电力和绿色电力的金额 */}
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
               <h5 className="text-gray-500 dark:text-gray-400 text-sm mb-1">普通电力花费</h5>
               <p className="text-xl font-bold text-red-600 dark:text-red-400">
                 {formatNumber(systemData.prices_e[powerMarketHour] * (systemData.user_total_power[companyIndex][powerMarketHour] - systemData.user_green_power[companyIndex][powerMarketHour]))} 元
               </p>
             </div>
             
             <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
               <h5 className="text-gray-500 dark:text-gray-400 text-sm mb-1">绿色电力花费</h5>
               <p className="text-xl font-bold text-red-600 dark:text-red-400">
                 {formatNumber(systemData.prices_e[powerMarketHour] * systemData.user_green_power[companyIndex][powerMarketHour])} 元
               </p>
             </div>
           </div>
         </div>
       </div>

        {/* 时间点选择模块 */}
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-4 border border-gray-200 dark:border-gray-800">
          <h4 className="text-md font-medium mb-2">电力市场时间选择</h4>
          
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="0"
              max="23"
              value={powerMarketHour}
              onChange={(e) => setPowerMarketHour(Number(e.target.value))}
              className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-600 dark:accent-blue-500"
            />
            
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">0h</span>
              <span className="text-sm font-medium min-w-[40px] text-center">{powerMarketHour}h</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">23h</span>
            </div>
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

             {/* 碳排放交易价格数据显示栏 */}
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
               <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
                 <h5 className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-2">REC</h5>
                 <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                   {formatNumber(systemData.prices_rec[carbonMarketHour])} 元/张
                 </p>
                 <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                   购买量: {formatNumber(systemData.user_rec[companyIndex][carbonMarketHour])}
                 </p>
                 <p className="text-sm font-medium mt-2 text-red-600 dark:text-red-400">
                   支出: {formatNumber(systemData.prices_rec[carbonMarketHour] * systemData.user_rec[companyIndex][carbonMarketHour])} 元
                 </p>
               </div>
               
               <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
                 <h5 className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-2">CCER</h5>
                 <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                   {formatNumber(systemData.prices_ccer[carbonMarketHour])} 元/吨
                 </p>
                 <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                   购买量: {formatNumber(systemData.user_ccer[companyIndex][carbonMarketHour])}
                 </p>
                 <p className="text-sm font-medium mt-2 text-red-600 dark:text-red-400">
                   支出: {formatNumber(systemData.prices_ccer[carbonMarketHour] * systemData.user_ccer[companyIndex][carbonMarketHour])} 元
                 </p>
               </div>
               
               <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
                 <h5 className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-2">碳排放权</h5>
                 <p className="text-2xl font-bold text-pink-600 dark:text-pink-400">
                   {formatNumber(systemData.prices_c[carbonMarketHour])} 元/吨
                 </p>
                 <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                   购买量: {formatNumber(systemData.user_Fco[companyIndex][carbonMarketHour])}
                 </p>
                 <p className="text-sm font-medium mt-2 text-red-600 dark:text-red-400">
                   支出: {formatNumber(systemData.prices_c[carbonMarketHour] * systemData.user_Fco[companyIndex][carbonMarketHour])} 元
                 </p>
               </div>
             </div>
           </div>
         </div>

        {/* 时间点选择模块 */}
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-4 border border-gray-200 dark:border-gray-800">
          <h4 className="text-md font-medium mb-2">碳排放市场时间选择</h4>
          
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="0"
              max="23"
              value={carbonMarketHour}
              onChange={(e) => setCarbonMarketHour(Number(e.target.value))}
              className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-pink-600 dark:accent-pink-500"
            />
            
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">0h</span>
              <span className="text-sm font-medium min-w-[40px] text-center">{carbonMarketHour}h</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">23h</span>
            </div>
          </div>
        </div>
      </div>

      {/* 企业总开销显示栏 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
        <h3 className="text-lg font-semibold mb-4">企业总开销</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-5 rounded-lg bg-blue-50 dark:bg-blue-900/20">
            <h4 className="text-gray-500 dark:text-gray-400 text-sm mb-1">企业总购电开支</h4>
            <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {formatNumber(totalExpenses.totalPowerExpense)} 元
            </p>
          </div>
          
          <div className="p-5 rounded-lg bg-pink-50 dark:bg-pink-900/20">
            <h4 className="text-gray-500 dark:text-gray-400 text-sm mb-1">企业总碳排放额开支</h4>
            <p className="text-3xl font-bold text-pink-600 dark:text-pink-400">
              {formatNumber(totalExpenses.totalCarbonExpense)} 元
            </p>
          </div>
          
          <div className="p-5 rounded-lg bg-gray-50 dark:bg-gray-800">
            <h4 className="text-gray-500 dark:text-gray-400 text-sm mb-1">企业总开支</h4>
            <p className="text-3xl font-bold text-gray-800 dark:text-white">
              {formatNumber(totalExpenses.totalExpense)} 元
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}