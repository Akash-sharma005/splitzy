/** Consistent success envelope: { success: true, data, meta? } */
export function ok(res, data, { status = 200, meta } = {}) {
  return res.status(status).json(meta ? { success: true, data, meta } : { success: true, data });
}

export function created(res, data) {
  return ok(res, data, { status: 201 });
}

export function noContent(res) {
  return res.status(204).end();
}
