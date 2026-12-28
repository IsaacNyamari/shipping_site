import { prisma } from '../lib/prisma';
import { applyImagery } from './imagery';

applyImagery()
  .then(() => console.log('Images ready.'))
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
