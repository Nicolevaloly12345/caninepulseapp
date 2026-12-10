import {
  getHealthPayload,
  sendJson,
  type ServerlessReq,
  type ServerlessRes,
} from '../server/geminiHandlers';

export default function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  sendJson(res, 200, getHealthPayload());
}
