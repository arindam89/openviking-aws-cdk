import { aws_ecr as ecr, aws_ecr_assets as ecrAssets, RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';

export interface EcrConstructProps {
  readonly dockerAssetPath: string;
}

export class EcrConstruct extends Construct {
  public readonly repository: ecr.Repository;
  public readonly imageAsset: ecrAssets.DockerImageAsset;

  public constructor(scope: Construct, id: string, props: EcrConstructProps) {
    super(scope, id);

    this.repository = new ecr.Repository(this, 'OpenVikingRepository', {
      imageScanOnPush: true,
      encryption: ecr.RepositoryEncryption.KMS,
      lifecycleRules: [
        {
          maxImageCount: 20,
        },
      ],
      removalPolicy: RemovalPolicy.DESTROY,
      emptyOnDelete: true,
    });

    this.imageAsset = new ecrAssets.DockerImageAsset(this, 'OpenVikingImageAsset', {
      directory: props.dockerAssetPath,
      file: 'docker/Dockerfile',
    });
  }
}
