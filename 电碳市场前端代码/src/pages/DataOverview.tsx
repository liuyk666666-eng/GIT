import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, Cell, ComposedChart, LabelList 
} from 'recharts';
import { systemData } from '../data/systemData';
import { cn } from '@/lib/utils';

export default function DataOverview() {
  // 为每个图表添加独立的时间选择状态
  const [powerChartHour, setPowerChartHour] = useState(12);
  const [recChartHour, setRecChartHour] = useState(12);
  const [ccerChartHour, setCcerChartHour] = useState(12);
  const [carbonChartHour, setCarbonChartHour] = useState(12);

  // 计算24小时总交易电量（三家企业之和）
  const totalPowerData = Array(24).fill(0).map((_, hour) => {
    return {
      hour,
      totalPower: systemData.user_total_power.reduce((sum, company) => sum + company[hour], 0),
      priceE: systemData.prices_e[hour],
      priceGP: systemData.prices_GP[hour]
    };
  });

  // 计算电力构成数据
  const calculatePowerComposition = (hour: number) => {
    const totalPower = systemData.user_total_power.reduce((sum, company) => sum + company[hour], 0);
    const greenPower = systemData.user_green_power.reduce((sum, company) => sum + company[hour], 0);
    const regularPower = totalPower - greenPower;
    
    return [
      { name: '普通电力', value: regularPower, color: '#3b82f6' },
      { name: '绿色电力', value: greenPower, color: '#10b981' }
    ];
  };

  // 当前选中时间点的电力构成
  const powerCompositionData = calculatePowerComposition(powerChartHour);

  // 格式化数字
  const formatNumber = (num: number) => {
    return Math.round(num * 100) / 100;
  };

  // 计算REC买入卖出数据
  const recData = useMemo(() => {
    return Array(24).fill(0).map((_, hour) => {
      // 计算卖出量（风力发电企业和光伏发电企业）
      let sellAmount = 0;
      // 风力发电企业REC卖出量
      for (let i = 0; i < systemData.wind_generation.length; i++) {
        sellAmount += systemData.wind_generation[i][hour] * systemData.wind_rec_percent[i][hour];
      }
      // 光伏发电企业REC卖出量
      for (let i = 0; i < systemData.pv_generation.length; i++) {
        sellAmount += systemData.pv_generation[i][hour] * systemData.pv_rec_percent[i][hour];
      }
      
      // 计算买入量（购电企业和火力发电企业）
      let buyAmount = 0;
      // 购电企业REC买入量
      for (let i = 0; i < systemData.user_rec.length; i++) {
        buyAmount += systemData.user_rec[i][hour];
      }
      // 火力发电企业REC买入量
      for (let i = 0; i < systemData.thermal_rec.length; i++) {
        buyAmount += systemData.thermal_rec[i][hour];
      }
      
      return {
        hour,
        sellAmount,
        buyAmount,
        price: systemData.prices_rec[hour]
      };
    });
  }, []);

  // 计算CCER买入卖出数据
  const ccerData = useMemo(() => {
    return Array(24).fill(0).map((_, hour) => {
      // 计算卖出量（风力发电企业和光伏发电企业）
      let sellAmount = 0;
      // 风力发电企业CCER卖出量
      for (let i = 0; i < systemData.wind_generation.length; i++) {
        sellAmount += systemData.wind_generation[i][hour] * systemData.wind_ccer_percent[i][hour];
      }
      // 光伏发电企业CCER卖出量
      for (let i = 0; i < systemData.pv_generation.length; i++) {
        sellAmount += systemData.pv_generation[i][hour] * systemData.pv_ccer_percent[i][hour];
      }
      
      // 计算买入量（购电企业和火力发电企业）
      let buyAmount = 0;
      // 购电企业CCER买入量
      for (let i = 0; i < systemData.user_ccer.length; i++) {
        buyAmount += systemData.user_ccer[i][hour];
      }
      // 火力发电企业CCER买入量
      for (let i = 0; i < systemData.thermal_ccer.length; i++) {
        buyAmount += systemData.thermal_ccer[i][hour];
      }
      
      return {
        hour,
        sellAmount,
        buyAmount,
        price: systemData.prices_ccer[hour]
      };
    });
  }, []);

  // 计算碳排放权买入卖出数据
  const carbonData = useMemo(() => {
    return Array(24).fill(0).map((_, hour) => {
      // 计算买入量和卖出量（购电企业和火力发电企业）
      let buyAmount = 0;
      let sellAmount = 0;
      
      // 购电企业碳排放权
      for (let i = 0; i < systemData.user_Fco.length; i++) {
        const value = systemData.user_Fco[i][hour];
        if (value > 0) {
          buyAmount += value;
        } else {
          sellAmount += Math.abs(value);
        }
      }
      
      // 火力发电企业碳排放权
      for (let i = 0; i < systemData.thermal_netcarbon.length; i++) {
        const value = systemData.thermal_netcarbon[i][hour];
        if (value > 0) {
          sellAmount += value;
        } else {
          buyAmount += Math.abs(value);
        }
      }
      
      return {
        hour,
        sellAmount,
        buyAmount,
        price: systemData.prices_c[hour]
      };
    });
  }, []);

  // 计算当前时间点的资金交易量
  const getCurrentPowerFinancialData = () => {
    const totalPower = systemData.user_total_power.reduce((sum, company) => sum + company[powerChartHour], 0);
    const greenPower = systemData.user_green_power.reduce((sum, company) => sum + company[powerChartHour], 0);
    const regularPower = totalPower - greenPower;
    
    return {
      regularPowerAmount: formatNumber(regularPower * systemData.prices_e[powerChartHour]),
      greenPowerAmount: formatNumber(greenPower * systemData.prices_GP[powerChartHour])
    };
  };

  const currentPowerFinancialData = getCurrentPowerFinancialData();

     // 时间选择器组件 - 改为点击对应时间点切换样式
  const TimeSelector = ({ 
    hour, 
    setHour, 
    label, 
    accentColor 
  }: { 
    hour: number; 
    setHour: (hour: number) => void; 
    label: string;
    accentColor: string;
  }) => {
    // 根据accentColor生成实际的Tailwind类名
    const getAccentClass = () => {
      if (accentColor.includes('blue')) return 'bg-blue-600 text-white dark:bg-blue-500 dark:text-white';
      if (accentColor.includes('purple')) return 'bg-purple-600 text-white dark:bg-purple-500 dark:text-white';
      if (accentColor.includes('indigo')) return 'bg-indigo-600 text-white dark:bg-indigo-500 dark:text-white';
      if (accentColor.includes('pink')) return 'bg-pink-600 text-white dark:bg-pink-500 dark:text-white';
      return 'bg-gray-600 text-white dark:bg-gray-400 dark:text-gray-800';
    };
    
     // 生成时间点数组
    const timePoints = Array.from({ length: 24 }, (_, i) => i);
    
    // 显示所有24个时间点，不再进行过滤
    
     return (
      <div className="mt-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4">
        <h4 className="text-md font-medium mb-3">{label}</h4>
        
        <div className="overflow-x-auto pb-2">
          <div className="flex space-x-1 min-w-max">
            {timePoints.map((timePoint) => (
              <button
                key={timePoint}
                onClick={() => setHour(timePoint)}
                className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-200 ${
                  hour === timePoint 
                    ? getAccentClass()
                    : 'bg-white text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {timePoint}
              </button>
            ))}
          </div>
        </div>
        
        <div className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          点击选择时间点: {hour}h
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* 电力/电价复合图表 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
        <h3 className="text-xl font-semibold mb-4">电力/电价复合图表</h3>
        
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={totalPowerData}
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
              
              {/* 总交易电量柱状图 */}
              <Bar 
                yAxisId="left" 
                dataKey="totalPower" 
                name="总交易电量(MW)" 
                fill="#60a5fa" 
                radius={[4, 4, 0, 0]}
              />
              
              {/* 普通电力价格折线图 */}
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="priceE" 
                name="普通电力价格(元/MWh)" 
                stroke="#3b82f6" 
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2 }}
              />
              
              {/* 绿色电力价格折线图 */}
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="priceGP" 
                name="绿色电力价格(元/MWh)" 
                stroke="#10b981" 
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6, stroke: '#10b981', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        
        {/* 电力资金交易量卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">普通电力资金交易量</h4>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{currentPowerFinancialData.regularPowerAmount} 元</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">当前时间: {powerChartHour}h</p>
          </div>
          
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">绿色电力资金交易量</h4>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">{currentPowerFinancialData.greenPowerAmount} 元</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">当前时间: {powerChartHour}h</p>
          </div>
        </div>
        
         {/* 电力/电价复合图表时间选择器 */}
        <TimeSelector 
          hour={powerChartHour} 
          setHour={setPowerChartHour} 
          label="选择电力数据时间点" 
          accentColor="blue"
        />
      </div>

      {/* 交易电力构成 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 交易电力构成扇形图 */}
        <div className="col-span-1 bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
          <h3 className="text-lg font-semibold mb-4">交易电力构成图</h3>
          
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
             <h4 className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-3">电力构成占比</h4>
             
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
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
               <h4 className="text-gray-500 dark:text-gray-400 text-sm mb-1">普通电力价格</h4>
               <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                  {formatNumber(systemData.prices_e[powerChartHour])} 元/MWh
               </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">当前时间: {powerChartHour}h</p>
             </div>
             
             <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
               <h4 className="text-gray-500 dark:text-gray-400 text-sm mb-1">绿色电力价格</h4>
               <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                  {formatNumber(systemData.prices_GP[powerChartHour])} 元/MWh
               </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">当前时间: {powerChartHour}h</p>
             </div>
           </div>
         </div>
       </div>

      {/* REC买入卖出总览表 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
        <h3 className="text-xl font-semibold mb-4">REC买入卖出总览</h3>
        
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={recData}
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
                label={{ value: 'REC交易量(本)', angle: -90, position: 'insideLeft' }} 
              />
              <YAxis 
                yAxisId="right" 
                orientation="right" 
                label={{ value: 'REC价格(元/本)', angle: 90, position: 'insideRight' }} 
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                  borderRadius: '8px', 
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }} 
                formatter={(value, name) => {
                  if (name === 'sellAmount') return [`${formatNumber(value as number)} 本`, '卖出量'];
                  if (name === 'buyAmount') return [`${formatNumber(value as number)} 本`, '买入量'];
                  if (name === 'price') return [`${formatNumber(value as number)} 元/本`, 'REC价格'];
                  return [value, name];
                }}
              />
              <Legend verticalAlign="top" height={36} />
              
              <Bar 
                yAxisId="left" 
                dataKey="sellAmount" 
                name="卖出量(本)" 
                fill="#10b981" 
                radius={[4, 4, 0, 0]}
                barSize={20}
              />
              
              <Bar 
                yAxisId="left" 
                dataKey="buyAmount" 
                name="买入量(本)" 
                fill="#ef4444" 
                radius={[4, 4, 0, 0]}
                barSize={20}
              />
              
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="price" 
                name="REC价格(元/本)" 
                stroke="#8b5cf6" 
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6, stroke: '#8b5cf6', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        
        {/* REC资金量卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">REC买入资金量</h4>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">
               {formatNumber(recData[recChartHour].buyAmount * recData[recChartHour].price)} 元
            </p>
             <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">当前时间: {recChartHour}h</p>
          </div>
          
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">REC卖出资金量</h4>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
               {formatNumber(recData[recChartHour].sellAmount * recData[recChartHour].price)} 元
            </p>
             <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">当前时间: {recChartHour}h</p>
          </div>
        </div>
        
         {/* REC买入卖出总览时间选择器 */}
        <TimeSelector 
          hour={recChartHour} 
          setHour={setRecChartHour} 
          label="选择REC数据时间点" 
          accentColor="purple"
        />
      </div>

      {/* CCER买入卖出总览表 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
        <h3 className="text-xl font-semibold mb-4">CCER买入卖出总览</h3>
        
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={ccerData}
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
                label={{ value: 'CCER交易量(吨)', angle: -90, position: 'insideLeft' }} 
              />
              <YAxis 
                yAxisId="right" 
                orientation="right" 
                label={{ value: 'CCER价格(元/吨)', angle: 90, position: 'insideRight' }} 
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                  borderRadius: '8px', 
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }} 
                formatter={(value, name) => {
                  if (name === 'sellAmount') return [`${formatNumber(value as number)} 吨`, '卖出量'];
                  if (name === 'buyAmount') return [`${formatNumber(value as number)} 吨`, '买入量'];
                  if (name === 'price') return [`${formatNumber(value as number)} 元/吨`, 'CCER价格'];
                  return [value, name];
                }}
              />
              <Legend verticalAlign="top" height={36} />
              
              <Bar 
                yAxisId="left" 
                dataKey="sellAmount" 
                name="卖出量(吨)" 
                fill="#10b981" 
                radius={[4, 4, 0, 0]}
                barSize={20}
              />
              
              <Bar 
                yAxisId="left" 
                dataKey="buyAmount" 
                name="买入量(吨)" 
                fill="#ef4444" 
                radius={[4, 4, 0, 0]}
                barSize={20}
              />
              
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="price" 
                name="CCER价格(元/吨)" 
                stroke="#8b5cf6" 
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6, stroke: '#8b5cf6', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        
        {/* CCER资金量卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">CCER买入资金量</h4>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">
               {formatNumber(ccerData[ccerChartHour].buyAmount * ccerData[ccerChartHour].price)} 元
            </p>
             <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">当前时间: {ccerChartHour}h</p>
          </div>
          
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">CCER卖出资金量</h4>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
               {formatNumber(ccerData[ccerChartHour].sellAmount * ccerData[ccerChartHour].price)} 元
            </p>
             <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">当前时间: {ccerChartHour}h</p>
          </div>
        </div>
        
         {/* CCER买入卖出总览时间选择器 */}
        <TimeSelector 
          hour={ccerChartHour} 
          setHour={setCcerChartHour} 
          label="选择CCER数据时间点" 
          accentColor="indigo"
        />
      </div>

      {/* 碳排放权买入卖出总览表 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-800">
        <h3 className="text-xl font-semibold mb-4">碳排放权买入卖出总览</h3>
        
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={carbonData}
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
                label={{ value: '碳排放权交易量(吨)', angle: -90, position: 'insideLeft' }} 
              />
              <YAxis 
                yAxisId="right" 
                orientation="right" 
                label={{ value: '碳排放权价格(元/吨)', angle: 90, position: 'insideRight' }} 
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                  borderRadius: '8px', 
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }} 
                formatter={(value, name) => {
                  if (name === 'sellAmount') return [`${formatNumber(value as number)} 吨`, '卖出量'];
                  if (name === 'buyAmount') return [`${formatNumber(value as number)} 吨`, '买入量'];
                  if (name === 'price') return [`${formatNumber(value as number)} 元/吨`, '碳排放权价格'];
                  return [value, name];
                }}
              />
              <Legend verticalAlign="top" height={36} />
              
              <Bar 
                yAxisId="left" 
                dataKey="sellAmount" 
                name="卖出量(吨)" 
                fill="#10b981" 
                radius={[4, 4, 0, 0]}
                barSize={20}
              />
              
              <Bar 
                yAxisId="left" 
                dataKey="buyAmount" 
                name="买入量(吨)" 
                fill="#ef4444" 
                radius={[4, 4, 0, 0]}
                barSize={20}
              />
              
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="price" 
                name="碳排放权价格(元/吨)" 
                stroke="#8b5cf6" 
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6, stroke: '#8b5cf6', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        
        {/* 碳排放权资金量卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">碳排放权买入资金量</h4>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">
               {formatNumber(carbonData[carbonChartHour].buyAmount * carbonData[carbonChartHour].price)} 元
            </p>
             <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">当前时间: {carbonChartHour}h</p>
          </div>
          
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">碳排放权卖出资金量</h4>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
               {formatNumber(carbonData[carbonChartHour].sellAmount * carbonData[carbonChartHour].price)} 元
            </p>
             <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">当前时间: {carbonChartHour}h</p>
          </div>
        </div>
        
         {/* 碳排放权买入卖出总览时间选择器 */}
        <TimeSelector 
          hour={carbonChartHour} 
          setHour={setCarbonChartHour} 
          label="选择碳排放权数据时间点" 
          accentColor="pink"
        />
      </div>
    </div>
  );
}