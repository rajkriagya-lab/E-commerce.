const logger = Object.freeze({
  info: (...args) => console.info(new Date().toISOString(), ...args),
  warn: (...args) => console.warn(new Date().toISOString(), ...args),
  error: (...args) => console.error(new Date().toISOString(), ...args),
});

export default logger;
