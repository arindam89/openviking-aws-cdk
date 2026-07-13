import { SecretValue, aws_secretsmanager as secretsmanager } from 'aws-cdk-lib';
import { Construct } from 'constructs';

export interface SecretsConstructProps {
  readonly openVikingApiKey?: string;
}

export class SecretsConstruct extends Construct {
  public readonly apiSecret: secretsmanager.Secret;

  public constructor(scope: Construct, id: string, props: SecretsConstructProps) {
    super(scope, id);

    this.apiSecret = props.openVikingApiKey
      ? new secretsmanager.Secret(this, 'OpenVikingApiSecret', {
          secretObjectValue: {
            OPENVIKING_API_KEY: SecretValue.unsafePlainText(props.openVikingApiKey),
          },
          description: 'OpenViking API key secret',
        })
      : new secretsmanager.Secret(this, 'OpenVikingApiSecret', {
          generateSecretString: {
            secretStringTemplate: '{}',
            generateStringKey: 'OPENVIKING_API_KEY',
            passwordLength: 48,
            excludePunctuation: true,
          },
          description: 'Auto-generated OpenViking API key secret',
        });
  }
}
