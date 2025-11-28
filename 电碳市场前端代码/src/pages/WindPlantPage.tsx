import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, Cell, ComposedChart, LabelList 
} from 'recharts';
import { systemData } from '../data/systemData';
import { useParams } from 'react-router-dom';
import { cn } from '@/lib/utils';

type CompanyType = 'a' | 'b';

export default function WindPlantPage() {
  const params = useParams();
  const company = params.company as CompanyType;
  const companyIndex = company === 'a' ? 0 : 1;
  
  const [selectedHour, setSelectedHour] = useState(12);

  // 电力市场数据
  const powerMarketData = useMemo(() => {
    return Array(24).fill(0).map((_, hour) => {
      return {
        hour,
        power: systemData.wind_generation[companyIndex][hour],
        priceGP: systemData.prices_GP[hour]
      };
    });
  }, [companyIndex]);

  // 计算绿色电力交易构成数据
  const calculateGreenPowerComposition = (hour: number) => {
    const generation = systemData.wind_generation[companyIndex][hour];
    const rec = generation * systemData.wind_rec_percent[companyIndex][hour];
    const ccer = generation * systemData.wind_ccer_percent[companyIndex][hour];
    const gp = generation * systemData.wind_gp_percent[companyIndex][hour];
    
    return [
      { name: 'REC', value: rec, color: '#60a5fa' },
      { name: 'CCER', value: ccer, color: '#8b5cf6' },
      { name: '绿色电力', value: gp, color: '#10b981' }
    ].filter(item => item.value > 0);
  };

  // 计算企业总盈利
  const calculateTotalProfit = () => {
    let totalProfit = 0;
    let totalGPProfit = 0;
    let totalCCERProfit = 0;
    let totalRECProfit = 0;
    
    for (let hour = 0; hour < 24; hour++) {
      const generation = systemData.wind_generation[companyIndex][hour];
      const gpPercent = systemData.wind_gp_percent[companyIndex][hour];
      const recPercent = systemData.wind_rec_percent[companyIndex][hour];
      const ccerPercent = systemData.wind_ccer_percent[companyIndex][hour];
      
      // 各项盈利计算
      const gpProfit = systemData.prices_GP[hour] * generation * gpPercent;
      const recProfit = systemData.prices_rec[hour] * generation * recPercent;
      const ccerProfit = systemData.prices_ccer[hour] * generation * ccerPercent;
      const hourProfit = gpProfit + recProfit + ccerProfit;
      
      // 累加
      totalProfit += hourProfit;
      totalGPProfit += gpProfit;
      totalRECProfit += recProfit;
      totalCCERProfit += ccerProfit;
    }
    
    return {
      totalProfit,
      totalGPProfit,
      totalCCERProfit,
      totalRECProfit
    };
  };

  // 当前选中时间点的数据
  const greenPowerCompositionData = calculateGreenPowerComposition(selectedHour);
  const totalProfit = calculateTotalProfit();

  // 格式化数字
  const formatNumber = (num: number) => {
    return Math.round(num * 100) / 100;
  };

  // 获取企业名称
  const getCompanyName = () => {
    return `风力发电企业-${company.toUpperCase()}`;
  };

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">{getCompanyName()} 最优投标策略</h2>
      
      {/* 电力市场部分 */}
      <div className="space-y-6">
        <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300">电力市场</h3>
        
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
          <h4 className="text-lg font-medium mb-4">风力发电图表</h4>
          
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
          {/* 绿色电力交易构成扇形图 */}
          <div className="col-span-1 bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
            <h4 className="text-lg font-medium mb-4">绿色电力交易构成图</h4>
            
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={greenPowerCompositionData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {greenPowerCompositionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                  <Tooltip 
                    formatter={(value) => [`${formatNumber(value as number)} MW`, '']}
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

           {/* 绿色电力构成占比输出栏 */}
           <div className="col-span-2 space-y-4">
             <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
               <h5 className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-3">绿色电力构成占比</h5>
               
               <div className="space-y-3">
                 {greenPowerCompositionData.map((item, index) => {
                   const total = greenPowerCompositionData.reduce((sum, entry) => sum + entry.value, 0);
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

             {/* 电力交易价格数据显示栏 */}
             <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
               <h5 className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-3">电力生产与盈利</h5>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                   <p className="text-sm text-gray-600 dark:text-gray-400">电力生产量</p>
                   <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                     {formatNumber(systemData.wind_generation[companyIndex][selectedHour])} MW
                   </p>
                 </div>
                 
                 <div>
                   <p className="text-sm text-gray-600 dark:text-gray-400">时段总收入</p>
                   <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                     {formatNumber(
                       systemData.prices_GP[selectedHour] * systemData.wind_generation[companyIndex][selectedHour] * systemData.wind_gp_percent[companyIndex][selectedHour] +
                       systemData.prices_rec[selectedHour] * systemData.wind_generation[companyIndex][selectedHour] * systemData.wind_rec_percent[companyIndex][selectedHour] +
                       systemData.prices_ccer[selectedHour] * systemData.wind_generation[companyIndex][selectedHour] * systemData.wind_ccer_percent[companyIndex][selectedHour]
                     )} 元
                   </p>
                 </div>
               </div>
             </div>
             
             <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800">
               <h5 className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-3">盈利明细</h5>
               <div className="grid grid-cols-3 gap-3">
                 <div>
                   <p className="text-sm text-gray-600 dark:text-gray-400">绿电盈利</p>
                   <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                     {formatNumber(systemData.prices_GP[selectedHour] * systemData.wind_generation[companyIndex][selectedHour] * systemData.wind_gp_percent[companyIndex][selectedHour])} 元
                   </p>
                 </div>
                 <div>
                   <p className="text-sm text-gray-600 dark:text-gray-400">REC盈利</p>
                   <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                     {formatNumber(systemData.prices_rec[selectedHour] * systemData.wind_generation[companyIndex][selectedHour] * systemData.wind_rec_percent[companyIndex][selectedHour])} 元
                   </p>
                 </div>
                 <div>
                   <p className="text-sm text-gray-600 dark:text-gray-400">CCER盈利</p>
                   <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                     {formatNumber(systemData.prices_ccer[selectedHour] * systemData.wind_generation[companyIndex][selectedHour] * systemData.wind_ccer_percent[companyIndex][selectedHour])} 元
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
              className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-green-600 dark:accent-green-500"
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
        <h3 className="text-lg font-semibold mb-4">企业总盈利</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-5 rounded-lg bg-green-50 dark:bg-green-900/20">
            <h4 className="text-gray-500 dark:text-gray-400 text-sm mb-1">企业总盈利</h4>
            <p className="text-3xl font-bold text-green-600 dark:text-green-400">
              {formatNumber(totalProfit.totalProfit)} 元
            </p>
          </div>
          
          <div className="p-5 rounded-lg bg-blue-50 dark:bg-blue-900/20">
            <h4 className="text-gray-500 dark:text-gray-400 text-sm mb-1">企业总绿电盈利</h4>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {formatNumber(totalProfit.totalGPProfit)} 元
            </p>
          </div>
          
          <div className="p-5 rounded-lg bg-purple-50 dark:bg-purple-900/20">
            <h4 className="text-gray-500 dark:text-gray-400 text-sm mb-1">企业总CCER盈利</h4>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {formatNumber(totalProfit.totalCCERProfit)} 元
            </p>
          </div>
          
          <div className="p-5 rounded-lg bg-cyan-50 dark:bg-cyan-900/20">
            <h4 className="text-gray-500 dark:text-gray-400 text-sm mb-1">企业总REC盈利</h4>
            <p className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">
              {formatNumber(totalProfit.totalRECProfit)} 元
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}