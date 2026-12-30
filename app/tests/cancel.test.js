import assert from 'node:assert/strict';
import {afterEach, beforeEach, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

const FIXED_NOW = '2026-06-15T09:00';
const FUTURE_DATE = '2026-06-16';
const TODAY_DATE = '2026-06-15';
const PAST_DATE = '2026-06-14';

let app;
beforeEach(async () => {
  app = await startTestServer({TEST_NOW: FIXED_NOW});
});
afterEach(async () => {
  await app.stop();
});

test('S1: đặt lịch cho buổi họp sắp tới', async () => {
  const response = await app.book({date: FUTURE_DATE, title: 'Buổi sắp tới'});
  assert.equal(response.status, 201);
});

test('S2: hủy được lịch chưa bắt đầu', async () => {
  const booked = await app.book({date: FUTURE_DATE, title: 'Buổi sắp tới'});
  assert.equal(booked.status, 201);

  const target = (await app.listBookings()).find((item) => item.title === 'Buổi sắp tới');
  assert.ok(target, 'Phải tìm thấy lịch vừa đặt');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'cancelled');
});

test('S3: khung giờ đã hủy đặt lại được', async () => {
  const first = await app.book({date: FUTURE_DATE, title: 'Buổi ban đầu'});
  assert.equal(first.status, 201);

  const target = (await app.listBookings()).find((item) => item.title === 'Buổi ban đầu');
  assert.ok(target, 'Phải tìm thấy lịch vừa đặt');

  const cancelled = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(cancelled.status, 200);

  const response = await app.book({date: FUTURE_DATE, title: 'Đặt lại'});
  assert.equal(response.status, 201);
});

test('S4: hủy lịch đã qua bị từ chối', async () => {
  const booked = await app.book({date: PAST_DATE, title: 'Đã qua'});
  assert.equal(booked.status, 201);

  const target = (await app.listBookings()).find((item) => item.title === 'Đã qua');
  assert.ok(target, 'Phải tìm thấy lịch vừa đặt');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
});

test('S5: hủy lịch đúng vào lúc bây giờ bị từ chối', async () => {
  const booked = await app.book({
    date: TODAY_DATE,
    startTime: '09:00',
    endTime: '10:00',
    title: 'Đúng giờ bắt đầu',
  });
  assert.equal(booked.status, 201);

  const target = (await app.listBookings()).find((item) => item.title === 'Đúng giờ bắt đầu');
  assert.ok(target, 'Phải tìm thấy lịch vừa đặt');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
});
