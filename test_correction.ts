import { NaturalQueryService } from './src/services/natural_query.service';

async function testSelfCorrection() {
  const query = "Give me day wise revenue of client gnc.com add things like domain, account_id, revenue (formated), phase, phase_label";
  console.log(`Starting test for query: ${query}`);
  
  try {
    const generator = NaturalQueryService.executeStreaming(query);
    for await (const chunk of generator) {
      console.log('CHUNK:', JSON.stringify(chunk, null, 2));
    }
  } catch (err: any) {
    console.error('Test Error:', err.message);
  }
}

testSelfCorrection();
