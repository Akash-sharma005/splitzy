import { Router } from 'express';
import * as c from './balances.controller.js';

const router = Router();

router.get('/groups/:groupId/balances', c.all);
router.get('/groups/:groupId/balances/simplified', c.simplified);
router.get('/groups/:groupId/balances/me', c.mine);

export default router;
