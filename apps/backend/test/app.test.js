import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('backend api', () => {
  it('returns health status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns enforced constraints in blueprint', async () => {
    const res = await request(app).get('/api/blueprint');
    expect(res.status).toBe(200);
    expect(res.body.constraints.minimumDepositEth).toBe(0.04);
    expect(res.body.constraints.withdrawalUnlockMultiple).toBe(10);
    expect(res.body.constraints.withdrawalsManualApproval).toBe(true);
    expect(Array.isArray(res.body.sections)).toBe(true);
    expect(res.body.sections.length).toBeGreaterThanOrEqual(12);
  });

  it('computes withdrawal progress correctly', async () => {
    const res = await request(app).post('/api/withdrawal/progress').send({
      lifetimeDepositsEth: 2,
      eligibleWagerVolumeEth: 15,
    });
    expect(res.status).toBe(200);
    expect(res.body.requirementEth).toBe(20);
    expect(res.body.progressPercent).toBe(75);
    expect(res.body.unlocked).toBe(false);
  });

  it('rejects invalid payloads', async () => {
    const res = await request(app).post('/api/withdrawal/progress').send({
      lifetimeDepositsEth: -1,
      eligibleWagerVolumeEth: 0,
    });
    expect(res.status).toBe(400);
  });
});
