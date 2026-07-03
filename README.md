# OpenViking AWS CDK

Production-ready AWS CDK TypeScript package to deploy OpenViking as a secure standalone MCP server on ECS Fargate with:

- Local Docker image build via CDK
- ECR repository + image asset output
- Public ALB endpoint
- AWS WAF v2 (IP reputation + common rules + rate limit)
- API key stored in AWS Secrets Manager
- CloudWatch logs and ECS metrics
- Least-privilege security groups and IAM grants

## Project Structure

```
.
├── bin/
│   └── openviking-cdk.ts
├── lib/
│   ├── openviking-stack.ts
│   └── constructs/
│       ├── alb-construct.ts
│       ├── ecr-construct.ts
│       ├── ecs-construct.ts
│       ├── secrets-construct.ts
│       └── waf-construct.ts
├── docker/
│   └── Dockerfile
├── config/
│   └── openviking.local.json
├── scripts/
│   ├── cleanup.sh
│   ├── deploy.sh
│   └── test-mcp.sh
├── .env.example
├── cdk.json
├── package.json
├── tsconfig.json
└── README.md
```

## Prerequisites

- Node.js 20+
- Docker running locally
- AWS CLI configured (`aws configure`)
- CDK bootstrap permissions in target account

## Environment Variables

Copy `.env.example` to `.env` and set values:

```bash
cp .env.example .env
```

Required/optional vars:

- `AWS_REGION` (default `us-east-1`)
- `AWS_ACCOUNT_ID` (required for bootstrap/deploy script)
- `OPENVIKING_API_KEY` (optional; auto-generated when omitted)
- `CONTAINER_CPU` (default `512`)
- `CONTAINER_MEMORY` (default `1024`)
- `DESIRED_COUNT` (default `1`)

## Deploy

```bash
npm install
npx cdk bootstrap aws://$AWS_ACCOUNT_ID/$AWS_REGION
npx cdk deploy --require-approval never
```

or use the wrapper:

```bash
./scripts/deploy.sh
```

## Stack Outputs

- `AlbDnsName`: Public ALB DNS name
- `ApiKeySecretArn`: Secrets Manager ARN holding `OPENVIKING_API_KEY`
- `ApiKeyFetchCommand`: CLI command to read secret JSON
- `EcsServiceArn`: ECS service ARN
- `EcrImageUri`: Built image URI

Retrieve token value:

```bash
aws secretsmanager get-secret-value \
  --secret-id <ApiKeySecretArn or name> \
  --query SecretString --output text
```

## Test MCP Endpoint

```bash
./scripts/test-mcp.sh <ALB_DNS> <TOKEN>
```

Example MCP client config:

```json
{
  "mcpServers": {
    "openviking-prod": {
      "type": "http",
      "url": "http://<ALB_DNS>/mcp",
      "headers": {
        "X-Api-Key": "<TOKEN>"
      }
    }
  }
}
```

## Cleanup

```bash
./scripts/cleanup.sh
```

## Security Notes

- API key is never hardcoded and can be rotated in Secrets Manager.
- ECS service only accepts traffic from the ALB security group.
- WAF blocks known bad IPs and throttles abusive request rates.
- CloudWatch retains logs for operational visibility.

## Troubleshooting

### Docker build fails

- Ensure Docker daemon is running.
- Re-run with `npm run synth` to verify CDK can bundle assets.

### ECS tasks fail health checks

- Check logs in `/aws/ecs/OpenVikingStack-*` log group.
- Verify OpenViking starts correctly with config at `/app/config/openviking.local.json`.

### Unauthorized MCP responses

- Ensure token value matches `OPENVIKING_API_KEY` in Secrets Manager.
- Confirm client sends either `X-Api-Key: <TOKEN>` or bearer authorization header.

### CDK bootstrap/deploy errors

- Verify `AWS_ACCOUNT_ID` and `AWS_REGION`.
- Ensure IAM principal has permissions for CloudFormation, IAM, ECR, ECS, ELB, WAF, and Secrets Manager.
