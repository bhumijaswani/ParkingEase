// src/api/rates.js
import axiosClient from './axiosClient';

let cached = null;

export async function getRates() {
  if (cached) return cached;
  try {
    const res = await axiosClient.get('/rates');
    cached = res.data;
    return cached;
  } catch {
    return []; // the receipt simply leaves the tariff out
  }
}