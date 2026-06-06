// Check database connection and outputs.
const mongoose = require('mongoose');

const getMongoUri = () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('Set MONGODB_URI before running this database check.');
  }

  return uri;
};

async function checkDatabase() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(getMongoUri());
    console.log('Connected to MongoDB');

    // Check if there are any agent outputs
    const AgentOutputSchema = new mongoose.Schema({}, { collection: 'agentoutputs', strict: false });
    const AgentOutput = mongoose.model('AgentOutput', AgentOutputSchema);
    
    const outputCount = await AgentOutput.countDocuments();
    console.log(`Found ${outputCount} agent outputs in database`);
    
    if (outputCount > 0) {
      const latestOutputs = await AgentOutput.find().sort({ createdAt: -1 }).limit(3);
      console.log('\nLatest outputs:');
      latestOutputs.forEach((output, index) => {
        console.log(`${index + 1}. ${output.title} (${output.agentType}) - ${output.status}`);
      });
    }

    // Check agents
    const AgentSchema = new mongoose.Schema({}, { collection: 'agents', strict: false });
    const Agent = mongoose.model('Agent', AgentSchema);
    
    const agentCount = await Agent.countDocuments();
    console.log(`\nFound ${agentCount} agents in database`);
    
    if (agentCount > 0) {
      const agents = await Agent.find().limit(5);
      console.log('\nAvailable agents:');
      agents.forEach((agent, index) => {
        console.log(`${index + 1}. ${agent.name} (${agent.type}) - ${agent.status}`);
      });
    }

  } catch (error) {
    console.error('Database error:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
    console.log('\nDatabase connection closed');
  }
}

checkDatabase();
