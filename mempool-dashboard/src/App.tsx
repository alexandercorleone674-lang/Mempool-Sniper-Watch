import { useState, useEffect, useRef } from 'react';
// IMPORTANTE: Ahora importamos también 'LineSeries'
import { createChart, ColorType, LineSeries } from 'lightweight-charts';

interface SniperAlert {
  type: string;
  value: number;
  hash: string;
  gas: number;
  timestamp: number;
}

function App() {
  const [alerts, setAlerts] = useState<SniperAlert[]>([]);
  const [status, setStatus] = useState('🔴 Desconectado');
  const [chartError, setChartError] = useState<string | null>(null);
  
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const seriesRef = useRef<any>(null);

  // 1. EFECTO DEL GRÁFICO (VERSIÓN v5 COMPATIBLE)
  useEffect(() => {
    if (!chartContainerRef.current) return;

    let chart: any;

    try {
      // Crear el gráfico
      chart = createChart(chartContainerRef.current, {
        layout: { 
          background: { type: ColorType.Solid, color: '#161b22' }, 
          textColor: '#c9d1d9', 
        },
        grid: { 
          vertLines: { color: '#30363d' }, 
          horzLines: { color: '#30363d' }, 
        },
        width: chartContainerRef.current.clientWidth,
        height: 300,
        // Ocultar logo de tradingview para limpiar la vista
        attributionLogo: false 
      });

      // --- CAMBIO CLAVE AQUÍ PARA VERSIÓN 5 ---
      // En lugar de addLineSeries(), usamos addSeries(LineSeries, opciones)
      const newSeries = chart.addSeries(LineSeries, { 
        color: '#d29922', 
        lineWidth: 2, 
      });
      
      seriesRef.current = newSeries;
      // ----------------------------------------
      
    } catch (err) {
      console.error("Error cargando gráfico:", err);
      setChartError("Error de versión en gráficos.");
    }

    const handleResize = () => {
      if (chart && chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (chart) chart.remove();
    };
  }, []);

  // 2. EFECTO DEL WEBSOCKET (Igual que antes)
  useEffect(() => {
    const connect = () => {
      const socket = new WebSocket('ws://localhost:8765');

      socket.onopen = () => setStatus('🟢 Conectado');
      
      socket.onclose = () => {
        setStatus('🔴 Desconectado');
        setTimeout(connect, 3000); // Reintentar
      };

      socket.onmessage = (event) => {
        try {
          const newAlert = JSON.parse(event.data);
          
          setAlerts((prev) => [newAlert, ...prev].slice(0, 10));

          // Actualizar gráfico
          if (seriesRef.current) {
            seriesRef.current.update({
              time: Math.floor(Date.now() / 1000),
              value: newAlert.gas,
            });
          }
        } catch (e) {
          console.error("Error data:", e);
        }
      };
    };

    connect();
  }, []);

  return (
    <div className="card">
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <h1>🦈 Mempool Sniper</h1>
        <div style={{color: status.includes('🟢') ? '#3fb950' : '#ff7b72', fontWeight: 'bold'}}>
          {status}
        </div>
      </div>

      {/* ÁREA DEL GRÁFICO */}
      <div 
        ref={chartContainerRef} 
        style={{ 
          border: '1px solid #30363d', 
          borderRadius: '8px', 
          overflow: 'hidden', 
          marginBottom: '20px',
          height: '300px',
          position: 'relative'
        }} 
      >
        {chartError && <div style={{padding: 20, color: 'red'}}>⚠️ {chartError}</div>}
      </div>

      <div style={{ marginTop: '20px' }}>
        {alerts.length === 0 ? (
          <div className="waiting">
            Esperando ballenas...
          </div>
        ) : (
          alerts.map((alert, index) => (
            <div key={index} className="alert-box">
              <span className="alert-value">🚨 {alert.value.toFixed(4)} ETH</span>
              <span className="alert-gas" style={{marginLeft: '10px'}}>⛽ {alert.gas.toFixed(2)} Gwei</span>
              <div style={{ fontSize: '0.8em', color: '#58a6ff' }}>{alert.hash}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default App;