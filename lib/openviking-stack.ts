import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as path from 'path';
import { AlbConstruct } from './constructs/alb-construct';
import { EcrConstruct } from './constructs/ecr-construct';
import { EcsConstruct } from './constructs/ecs-construct';
import { SecretsConstruct } from './constructs/secrets-construct';
import { WafConstruct } from './constructs/waf-construct';

export interface OpenVikingStackProps extends cdk.StackProps {
  readonly openVikingApiKey?: string;
  readonly containerCpu: number;
  readonly containerMemoryMiB: number;
  readonly desiredCount: number;
}

export class OpenVikingStack extends cdk.Stack {
  public constructor(scope: Construct, id: string, props: OpenVikingStackProps) {
    super(scope, id, props);

    const vpc = new cdk.aws_ec2.Vpc(this, 'OpenVikingVpc', {
      maxAzs: 2,
      natGateways: 0,
      subnetConfiguration: [
        {
          name: 'public',
          subnetType: cdk.aws_ec2.SubnetType.PUBLIC,
          cidrMask: 24,
        },
      ],
    });

    const ecr = new EcrConstruct(this, 'Ecr', {
      dockerAssetPath: path.resolve(__dirname, '..'),
    });

    const secrets = new SecretsConstruct(this, 'Secrets', {
      openVikingApiKey: props.openVikingApiKey,
    });

    const alb = new AlbConstruct(this, 'Alb', {
      vpc,
    });

    const ecs = new EcsConstruct(this, 'Ecs', {
      vpc,
      imageAsset: ecr.imageAsset,
      apiSecret: secrets.apiSecret,
      albSecurityGroup: alb.securityGroup,
      containerCpu: props.containerCpu,
      containerMemoryMiB: props.containerMemoryMiB,
      desiredCount: props.desiredCount,
    });

    alb.targetGroup.addTarget(ecs.service);

    new WafConstruct(this, 'Waf', {
      resourceArn: alb.loadBalancer.loadBalancerArn,
    });

    new cdk.CfnOutput(this, 'AlbDnsName', {
      value: alb.loadBalancer.loadBalancerDnsName,
      description: 'Public ALB DNS for OpenViking MCP endpoint',
    });

    new cdk.CfnOutput(this, 'ApiKeySecretArn', {
      value: secrets.apiSecret.secretArn,
      description: 'Secrets Manager ARN containing OPENVIKING_API_KEY',
    });

    new cdk.CfnOutput(this, 'ApiKeyFetchCommand', {
      value: `aws secretsmanager get-secret-value --secret-id ${secrets.apiSecret.secretName} --query SecretString --output text`,
      description: 'AWS CLI command to retrieve generated API key JSON',
    });

    new cdk.CfnOutput(this, 'EcsServiceArn', {
      value: ecs.service.serviceArn,
      description: 'OpenViking ECS service ARN',
    });

    new cdk.CfnOutput(this, 'EcrImageUri', {
      value: ecr.imageAsset.imageUri,
      description: 'Built OpenViking image URI',
    });
  }
}
