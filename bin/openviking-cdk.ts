#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { OpenVikingStack } from '../lib/openviking-stack';

const app = new cdk.App();

const region = process.env.AWS_REGION ?? 'us-east-1';
const account = process.env.AWS_ACCOUNT_ID;

new OpenVikingStack(app, 'OpenVikingStack', {
  env: {
    account,
    region,
  },
  openVikingApiKey: process.env.OPENVIKING_API_KEY,
  containerCpu: Number(process.env.CONTAINER_CPU ?? app.node.tryGetContext('openviking')?.defaultCpu ?? 512),
  containerMemoryMiB: Number(process.env.CONTAINER_MEMORY ?? app.node.tryGetContext('openviking')?.defaultMemoryLimitMiB ?? 1024),
  desiredCount: Number(process.env.DESIRED_COUNT ?? app.node.tryGetContext('openviking')?.defaultDesiredCount ?? 1),
});
