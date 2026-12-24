import { sample } from '../mock/sample.js';

// Sample data for now. Nothing is saved, and there is no server behind it yet.
export const api = {
  get: (path) => sample('GET', path),
  post: (path, body = {}) => sample('POST', path, body),
  put: (path, body) => sample('PUT', path, body),
  delete: (path) => sample('DELETE', path),
};

export { streamComment } from '../mock/sample.js';
