import http from 'node:http';
import {createRoomHub} from '../multiplayer/hub.js';
import {RedisRoomStore} from '../multiplayer/store.js';
let hub;
const server=http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');
 const configured=!!(process.env.KV_REST_API_URL&&process.env.KV_REST_API_TOKEN);
 res.statusCode=configured?200:503;res.end(JSON.stringify({available:configured,version:1,maxPlayers:8}));
});
server.on('upgrade',(req,socket,head)=>{
 try{hub??=createRoomHub({store:new RedisRoomStore()});hub.upgrade(req,socket,head)}catch{socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n')}
});
export default server;
