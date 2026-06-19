import { races } from './races';
import { classes } from './classes';
import { jargon } from './jargon';

export const entityDB = {
  ...races,
  ...classes,
  ...jargon
};
