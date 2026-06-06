// Test script to simulate commissioning work
const testCommission = async () => {
  try {
    console.log('🔄 Testing commission workflow...');
    
    // Simulate a commission request
    const commissionData = {
      agentType: 'designer',
      title: 'Create design brief for new client website',
      description: 'Need a comprehensive design brief for a modern e-commerce website',
      requirements: [
        'Mobile-first responsive design',
        'Modern and clean aesthetic', 
        'Accessibility compliant',
        'Brand color integration'
      ],
      priority: 'medium'
    };

    const response = await fetch('http://localhost:3002/api/commission', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commissionData)
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅ Commission submitted:', result.commission.requestId);
      console.log('⏳ Agent assigned, waiting for completion...');
      
      // Wait 6 seconds for the mock output to be created
      setTimeout(async () => {
        try {
          // Try to fetch outputs
          const outputsResponse = await fetch('http://localhost:3002/api/outputs');
          if (outputsResponse.status === 401) {
            console.log('🔐 Need authentication to view outputs');
            console.log('💡 Go to http://localhost:3002/dashboard/outputs to see results');
          } else if (outputsResponse.ok) {
            const outputs = await outputsResponse.json();
            console.log(`📁 Found ${outputs.outputs?.length || 0} outputs in database`);
          }
        } catch (error) {
          console.error('❌ Error checking outputs:', error.message);
        }
      }, 6000);
      
    } else {
      const error = await response.text();
      console.log('❌ Commission failed:', error);
      
      if (response.status === 401) {
        console.log('🔐 Authentication required - this is expected for API testing');
        console.log('💡 Use the dashboard UI at http://localhost:3002/dashboard/outputs');
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
};

testCommission();