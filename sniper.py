import asyncio
import json
import websockets
from web3 import AsyncWeb3, WebSocketProvider
from colorama import init, Fore, Style

init()

# ---------------------------------------------------------
# CONFIGURACIÓN
# ---------------------------------------------------------
ALCHEMY_URL = "wss://eth-mainnet.g.alchemy.com/v2/mAMUa-haLL7PDhGZlSg4M"
UNISWAP_ROUTER = "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D"
WS_PORT = 8765  # Puerto donde se conectará tu Dashboard Web

# Lista de clientes conectados (tu navegador)
connected_clients = set()

async def broadcast_alert(data):
    """Envía el JSON de la alerta a todos los navegadores conectados"""
    if connected_clients:
        message = json.dumps(data)
        # Enviar a todos los clientes conectados
        await asyncio.gather(*[client.send(message) for client in connected_clients])

async def handler(websocket):
    """Maneja nuevas conexiones del Dashboard"""
    connected_clients.add(websocket)
    print(f"{Fore.BLUE}🔌 Nuevo cliente conectado al Dashboard.{Style.RESET_ALL}")
    try:
        await websocket.wait_closed()
    finally:
        connected_clients.remove(websocket)
        print(f"{Fore.RED}🔌 Cliente desconectado.{Style.RESET_ALL}")

async def monitor_mempool():
    print(f"{Fore.CYAN}📡 Iniciando Radar + Servidor WebSocket en puerto {WS_PORT}...{Style.RESET_ALL}")
    
    async with AsyncWeb3(WebSocketProvider(ALCHEMY_URL)) as w3:
        await w3.eth.subscribe("newPendingTransactions")
        print(f"{Fore.GREEN}✅ Conectado a Ethereum. Esperando presas...{Style.RESET_ALL}")

        async for response in w3.socket.process_subscriptions():
            try:
                tx_hash = response['result']
                try:
                    tx = await w3.eth.get_transaction(tx_hash)
                    
                    if tx.get('to') and tx.get('to').lower() == UNISWAP_ROUTER.lower():
                        value_eth = float(w3.from_wei(tx['value'], 'ether'))
                        
                        # Si encontramos algo interesante (> 0.05 ETH)
                        if value_eth >= 0.1: 
                            gas_gwei = tx['gasPrice'] / 10**9
                            
                            # 1. IMPRIMIR EN TERMINAL (Para ti)
                            print(f"\n{Fore.YELLOW}🔔 ALERTA: {value_eth:.4f} ETH {Fore.CYAN}-> Uniswap ({gas_gwei:.2f} Gwei){Style.RESET_ALL}")
                            
                            # 2. ENVIAR AL DASHBOARD (Para la web)
                            alert_data = {
                                "type": "sniper_alert",
                                "value": value_eth,
                                "hash": tx_hash.hex(),
                                "gas": gas_gwei,
                                "timestamp": asyncio.get_event_loop().time()
                            }
                            await broadcast_alert(alert_data)
                            
                    else:
                        print(f"{Fore.BLACK}.{Style.RESET_ALL}", end="", flush=True)

                except Exception:
                    continue
            except Exception:
                pass

async def main():
    # Ejecutar el monitor y el servidor al mismo tiempo
    server = await websockets.serve(handler, "localhost", WS_PORT)
    await asyncio.gather(monitor_mempool(), server.wait_closed())

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass