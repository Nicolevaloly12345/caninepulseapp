import {
  processAnalyzeDog,
  readJsonBody,
  sendJson,
  type ServerlessReq,
  type ServerlessRes,
} from '../server/geminiHandlers';

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const result = await processAnalyzeDog(body);
    sendJson(res, result.status, result.data);
  } catch (err) {
    sendJson(res, 400, {
      error: err instanceof Error ? err.message : 'Invalid request payload.',
    });
  }
}
