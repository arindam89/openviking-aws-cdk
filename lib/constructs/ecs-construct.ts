import { aws_ec2 as ec2, aws_ecs as ecs, aws_logs as logs, aws_secretsmanager as secretsmanager, Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { DockerImageAsset } from 'aws-cdk-lib/aws-ecr-assets';

export interface EcsConstructProps {
  readonly vpc: ec2.IVpc;
  readonly imageAsset: DockerImageAsset;
  readonly apiSecret: secretsmanager.ISecret;
  readonly albSecurityGroup: ec2.ISecurityGroup;
  readonly containerCpu: number;
  readonly containerMemoryMiB: number;
  readonly desiredCount: number;
}

export class EcsConstruct extends Construct {
  public readonly cluster: ecs.Cluster;
  public readonly service: ecs.FargateService;
  public readonly serviceSecurityGroup: ec2.SecurityGroup;

  public constructor(scope: Construct, id: string, props: EcsConstructProps) {
    super(scope, id);

    this.cluster = new ecs.Cluster(this, 'OpenVikingCluster', {
      vpc: props.vpc,
      containerInsightsV2: ecs.ContainerInsights.ENABLED,
    });

    this.serviceSecurityGroup = new ec2.SecurityGroup(this, 'ServiceSecurityGroup', {
      vpc: props.vpc,
      description: 'Allow only ALB access to OpenViking ECS service',
      allowAllOutbound: true,
    });

    this.serviceSecurityGroup.addIngressRule(props.albSecurityGroup, ec2.Port.tcp(1933), 'Allow ALB to reach OpenViking');

    const taskDefinition = new ecs.FargateTaskDefinition(this, 'OpenVikingTaskDefinition', {
      cpu: props.containerCpu,
      memoryLimitMiB: props.containerMemoryMiB,
      runtimePlatform: {
        operatingSystemFamily: ecs.OperatingSystemFamily.LINUX,
        cpuArchitecture: ecs.CpuArchitecture.X86_64,
      },
    });

    const logGroup = new logs.LogGroup(this, 'OpenVikingLogGroup', {
      retention: logs.RetentionDays.ONE_MONTH,
    });

    taskDefinition.addContainer('OpenVikingContainer', {
      image: ecs.ContainerImage.fromDockerImageAsset(props.imageAsset),
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: 'openviking',
        logGroup,
      }),
      portMappings: [{ containerPort: 1933, protocol: ecs.Protocol.TCP }],
      secrets: {
        OPENVIKING_API_KEY: ecs.Secret.fromSecretsManager(props.apiSecret, 'OPENVIKING_API_KEY'),
      },
      environment: {
        OPENVIKING_CONFIG_PATH: '/app/config/openviking.local.json',
        OPENVIKING_HOST: '0.0.0.0',
        OPENVIKING_PORT: '1933',
      },
      healthCheck: {
        command: ['CMD-SHELL', 'curl -f http://localhost:1933/mcp || exit 1'],
        interval: Duration.seconds(30),
        timeout: Duration.seconds(5),
        retries: 3,
        startPeriod: Duration.seconds(60),
      },
    });

    this.service = new ecs.FargateService(this, 'OpenVikingService', {
      cluster: this.cluster,
      taskDefinition,
      desiredCount: props.desiredCount,
      assignPublicIp: true,
      securityGroups: [this.serviceSecurityGroup],
      vpcSubnets: {
        subnetType: ec2.SubnetType.PUBLIC,
      },
      minHealthyPercent: 50,
      maxHealthyPercent: 200,
      circuitBreaker: {
        rollback: true,
      },
    });
  }
}
