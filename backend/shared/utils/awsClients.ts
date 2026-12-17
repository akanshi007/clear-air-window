import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { CloudWatchClient } from '@aws-sdk/client-cloudwatch';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { SNSClient } from '@aws-sdk/client-sns';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

export function getAwsRegion(): string {
  return process.env.AWS_REGION?.trim() || 'ap-south-1';
}

let dynamoDocClient: DynamoDBDocumentClient | null = null;
let snsClient: SNSClient | null = null;
let bedrockClient: BedrockRuntimeClient | null = null;
let cloudWatchClient: CloudWatchClient | null = null;

export function getDynamoDocClient(): DynamoDBDocumentClient {
  if (!dynamoDocClient) {
    const raw = new DynamoDBClient({ region: getAwsRegion() });
    dynamoDocClient = DynamoDBDocumentClient.from(raw, {
      marshallOptions: { removeUndefinedValues: true },
    });
  }
  return dynamoDocClient;
}

export function getSnsClient(): SNSClient {
  if (!snsClient) {
    snsClient = new SNSClient({ region: getAwsRegion() });
  }
  return snsClient;
}

export function getBedrockClient(): BedrockRuntimeClient {
  if (!bedrockClient) {
    bedrockClient = new BedrockRuntimeClient({ region: process.env.BEDROCK_REGION?.trim() || getAwsRegion() });
  }
  return bedrockClient;
}

export function getCloudWatchClient(): CloudWatchClient {
  if (!cloudWatchClient) {
    cloudWatchClient = new CloudWatchClient({ region: getAwsRegion() });
  }
  return cloudWatchClient;
}
