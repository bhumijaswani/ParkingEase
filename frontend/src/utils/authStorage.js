// src/utils/authStorage.js
// Two separate sessions, so a staff login and a customer login can never be mixed up.
const KEYS = {
  staff: { token: 'parkease_staff_token', user: 'parkease_staff_user' },
  customer: { token: 'parkease_customer_token', user: 'parkease_customer_user' },
};

function save(kind, token, user) {
  if (!token || !user) return; // never store "undefined"
  localStorage.setItem(KEYS[kind].token, token);
  localStorage.setItem(KEYS[kind].user, JSON.stringify(user));
}

function readUser(kind) {
  try {
    return JSON.parse(localStorage.getItem(KEYS[kind].user));
  } catch {
    return null;
  }
}

function clear(kind) {
  localStorage.removeItem(KEYS[kind].token);
  localStorage.removeItem(KEYS[kind].user);
}

export const saveStaffAuth = (token, user) => save('staff', token, user);
export const getStaffToken = () => localStorage.getItem(KEYS.staff.token);
export const getStaffUser = () => readUser('staff');
export const clearStaffAuth = () => clear('staff');

export const saveCustomerAuth = (token, user) => save('customer', token, user);
export const getCustomerToken = () => localStorage.getItem(KEYS.customer.token);
export const getCustomerUser = () => readUser('customer');
export const clearCustomerAuth = () => clear('customer');