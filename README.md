# 🦈 Mempool Sniper Watch (Ethereum Real-time Monitor)

![Tech Stack](https://img.shields.io/badge/Stack-Python_%7C_React_%7C_WebSockets-blue)
![Status](https://img.shields.io/badge/Status-Active_Mainnet-green)

Un sistema de **Ciberinteligencia Financiera** que monitorea la Mempool de Ethereum en tiempo real para detectar "Ballenas" y patrones de ataque MEV (Sandwich Attacks) antes de que se confirmen en la Blockchain.

## 🚀 Arquitectura Técnica

* **Backend (Python AsyncIO):**
    * Conexión directa a Nodos RPC (Alchemy) vía **WebSockets Seguros (WSS)**.
    * Filtrado de transacciones de alto valor (>0.1 ETH) hacia Uniswap V2.
    * Servidor de transmisión de datos en puerto `8765`.
* **Frontend (React + Vite):**
    * Visualización de datos financieros con **Lightweight Charts** (TradingView engine).
    * Conexión nativa WebSocket para latencia <50ms.
    * Interfaz Cyberpunk reactiva.

## 🛠️ Instalación

### Backend
```bash
cd backend
pip install web3 websockets colorama
python sniper.py