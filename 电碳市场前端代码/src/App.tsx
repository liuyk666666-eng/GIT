import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import DataOverview from "./pages/DataOverview";
import PowerBuyerPage from "./pages/PowerBuyerPage";
import ThermalPlantPage from "./pages/ThermalPlantPage";
import WindPlantPage from "./pages/WindPlantPage";
import PVPlantPage from "./pages/PVPlantPage";
import DataAnomalyDetection from "./pages/DataAnomalyDetection";
import DataManager from "./pages/data_manager";
import MerkleSystem from "./pages/Merkle";
import Register from "./pages/Register";
import Sign from "./pages/sign";
import Regulator from "./pages/Regulator";
import { AuthContext } from './contexts/authContext';

import { useState } from "react";





export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(true); // 默认为已认证状态，方便展示

  const logout = () => {
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, setIsAuthenticated, logout }}
    >
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<DataOverview />} />
          <Route path="/power-buyers/:company" element={<PowerBuyerPage />} />
          <Route path="/thermal-plants/:company" element={<ThermalPlantPage />} />
          <Route path="/wind-plants/:company" element={<WindPlantPage />} />
          <Route path="/pv-plants/:company" element={<PVPlantPage />} />
          <Route path="/data-management/anomaly" element={<DataAnomalyDetection />} />
          <Route path="/information-exchange/market/register" element={<Register />} />
          <Route path="/information-exchange/market/sign" element={<Sign />} /> 
          <Route path="/information-exchange/management/regulator" element={<Regulator />} /> 
          <Route path="/information-exchange/management/data-manager" element={<DataManager />} />
          <Route path="/information-exchange/management/merkle" element={<MerkleSystem />} /> 
          
        </Route>
      </Routes>
    </AuthContext.Provider>
  );
}
