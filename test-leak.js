#!/usr/bin/env node

/**
 * Comprehensive Memory Leak Test
 * 
 * Creates intentional leaks to test the heap analyzer:
 * 1. Array accumulation (unbounded growth)
 * 2. Closure leak (retaining large scope)
 * 3. Timer leak (not cleared)
 * 4. Event listener leak (not removed)
 * 5. String duplication
 * 6. Large object retention
 * 
 * Takes 2 snapshots:
 * - baseline.heapsnapshot (after initial setup)
 * - after-leak.heapsnapshot (after accumulating leaks)
 */

const v8 = require('v8');
const fs = require('fs');
const { EventEmitter } = require('events');

console.log('🧪 Memory Leak Test - Creating Intentional Leaks\n');

// =============================================================================
// LEAK 1: Array Accumulation (Unbounded Growth)
// =============================================================================
const leakyArray = [];
let arrayLeakInterval;

function startArrayLeak() {
  console.log('📊 Starting Array Leak...');
  arrayLeakInterval = setInterval(() => {
    // Add 1000 items every 100ms
    for (let i = 0; i < 1000; i++) {
      leakyArray.push({
        id: Date.now() + i,
        data: new Array(100).fill('leak-data-' + i),
        timestamp: new Date().toISOString()
      });
    }
  }, 100);
}

// =============================================================================
// LEAK 2: Closure Leak (Retaining Large Scope)
// =============================================================================
const closureLeaks = [];

function createClosureLeak() {
  console.log('🔒 Creating Closure Leaks...');
  
  // Large data that will be retained by closures
  const largeData = {
    buffer: new Array(10000).fill('large-data'),
    metadata: { size: 10000, type: 'test' }
  };
  
  // Closure only needs the id, but retains entire largeData
  for (let i = 0; i < 100; i++) {
    const closure = function() {
      // This closure captures the entire largeData object
      // even though it only needs the length
      return largeData.buffer.length;
    };
    closureLeaks.push(closure);
  }
}

// =============================================================================
// LEAK 3: Timer Leak (Not Cleared)
// =============================================================================
const timerIds = [];

function createTimerLeaks() {
  console.log('⏰ Creating Timer Leaks...');
  
  // Create multiple timers that are never cleared
  for (let i = 0; i < 50; i++) {
    const timerId = setInterval(() => {
      // Timer callback retains references
      const data = new Array(100).fill(`timer-${i}-data`);
      // Do nothing, but keep running
    }, 5000);
    
    timerIds.push(timerId);
    // Note: We're NOT clearing these timers!
  }
}

// =============================================================================
// LEAK 4: Event Listener Leak (Not Removed)
// =============================================================================
const emitter = new EventEmitter();
const eventHandlers = [];

function createEventListenerLeaks() {
  console.log('👂 Creating Event Listener Leaks...');
  
  // Add many event listeners that retain closures
  for (let i = 0; i < 100; i++) {
    const largeBuffer = new Array(1000).fill(`event-data-${i}`);
    
    const handler = () => {
      // Handler retains largeBuffer
      return largeBuffer.length;
    };
    
    emitter.on('data', handler);
    eventHandlers.push(handler);
    // Note: We're NOT removing these listeners!
  }
}

// =============================================================================
// LEAK 5: String Duplication
// =============================================================================
const stringCache = [];

function createStringLeaks() {
  console.log('📝 Creating String Duplication Leaks...');
  
  // Create many duplicate strings instead of reusing
  for (let i = 0; i < 500; i++) {
    // BAD: Creating new string each time
    stringCache.push('DUPLICATE_STRING_CONSTANT');
    stringCache.push('ANOTHER_DUPLICATE_CONSTANT');
    stringCache.push('YET_ANOTHER_DUPLICATE');
  }
}

// =============================================================================
// LEAK 6: Large Object Retention
// =============================================================================
const retainedObjects = [];

function createLargeObjectLeaks() {
  console.log('📦 Creating Large Object Leaks...');
  
  for (let i = 0; i < 20; i++) {
    const largeObject = {
      id: i,
      buffer: Buffer.alloc(1024 * 1024), // 1MB buffer
      data: new Array(10000).fill(`large-object-${i}`),
      nested: {
        moreData: new Array(5000).fill('nested-data'),
        timestamp: Date.now()
      }
    };
    
    retainedObjects.push(largeObject);
  }
}

// =============================================================================
// Test Execution
// =============================================================================

async function runTest() {
  console.log('Starting test in 2 seconds...\n');
  await sleep(2000);
  
  // Take baseline snapshot
  console.log('📸 Taking BASELINE snapshot...');
  takeSnapshot('baseline.heapsnapshot');
  console.log('✅ Baseline snapshot saved\n');
  
  await sleep(1000);
  
  // Start creating leaks
  console.log('🔥 Creating memory leaks...\n');
  
  startArrayLeak();
  createClosureLeak();
  createTimerLeaks();
  createEventListenerLeaks();
  createStringLeaks();
  createLargeObjectLeaks();
  
  console.log('\n⏳ Letting leaks accumulate for 5 seconds...\n');
  await sleep(5000);
  
  // Take after-leak snapshot
  console.log('📸 Taking AFTER-LEAK snapshot...');
  takeSnapshot('after-leak.heapsnapshot');
  console.log('✅ After-leak snapshot saved\n');
  
  // Stop the interval to prevent further growth
  clearInterval(arrayLeakInterval);
  
  // Print summary
  console.log('📊 Leak Summary:');
  console.log('================');
  console.log(`Array items: ${leakyArray.length}`);
  console.log(`Closures created: ${closureLeaks.length}`);
  console.log(`Timers created: ${timerIds.length} (NOT cleared)`);
  console.log(`Event listeners: ${eventHandlers.length} (NOT removed)`);
  console.log(`String cache: ${stringCache.length} items`);
  console.log(`Large objects: ${retainedObjects.length}`);
  console.log(`Event emitter listeners: ${emitter.listenerCount('data')}`);
  
  console.log('\n✅ Test complete!\n');
  console.log('🔍 Now run comparison:');
  console.log('   node compare.js baseline.heapsnapshot after-leak.heapsnapshot\n');
  
  // Keep process alive briefly to ensure snapshot is written
  await sleep(1000);
  
  process.exit(0);
}

function takeSnapshot(filename) {
  const snapshotPath = v8.writeHeapSnapshot(filename);
  console.log(`   Snapshot written to: ${snapshotPath}`);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Handle errors
process.on('unhandledRejection', (err) => {
  console.error('Error:', err);
  process.exit(1);
});

// Run the test
runTest();