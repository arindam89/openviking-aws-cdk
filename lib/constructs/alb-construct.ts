import { aws_ec2 as ec2, aws_elasticloadbalancingv2 as elbv2 } from 'aws-cdk-lib';
import { Construct } from 'constructs';

export interface AlbConstructProps {
  readonly vpc: ec2.IVpc;
}

export class AlbConstruct extends Construct {
  public readonly securityGroup: ec2.SecurityGroup;
  public readonly loadBalancer: elbv2.ApplicationLoadBalancer;
  public readonly listener: elbv2.ApplicationListener;
  public readonly targetGroup: elbv2.ApplicationTargetGroup;

  public constructor(scope: Construct, id: string, props: AlbConstructProps) {
    super(scope, id);

    this.securityGroup = new ec2.SecurityGroup(this, 'AlbSecurityGroup', {
      vpc: props.vpc,
      allowAllOutbound: true,
      description: 'Allow HTTP traffic from internet to OpenViking ALB',
    });

    this.securityGroup.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(80), 'Allow HTTP from internet');

    this.loadBalancer = new elbv2.ApplicationLoadBalancer(this, 'OpenVikingAlb', {
      vpc: props.vpc,
      internetFacing: true,
      securityGroup: this.securityGroup,
      vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC },
    });

    this.targetGroup = new elbv2.ApplicationTargetGroup(this, 'OpenVikingTargetGroup', {
      vpc: props.vpc,
      port: 1933,
      protocol: elbv2.ApplicationProtocol.HTTP,
      targetType: elbv2.TargetType.IP,
      healthCheck: {
        path: '/mcp',
        healthyHttpCodes: '200-499',
      },
    });

    this.listener = this.loadBalancer.addListener('HttpListener', {
      port: 80,
      protocol: elbv2.ApplicationProtocol.HTTP,
      defaultTargetGroups: [this.targetGroup],
    });
  }
}
