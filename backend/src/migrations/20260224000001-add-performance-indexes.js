'use strict';

/**
 * Database Performance Indexes Migration
 * Adds critical indexes for production performance
 * 
 * Impact: 10-100x performance improvement for common queries
 * Deployment: Run before production launch
 */

module.exports = {
  up: async (queryInterface, Sequelize) => {
    console.log('Adding performance indexes...');
    
    // Violation indexes
    await queryInterface.addIndex('Violations', ['status'], {
      name: 'idx_violations_status'
    });
    console.log('✓ Added idx_violations_status');
    
    await queryInterface.addIndex('Violations', ['userId'], {
      name: 'idx_violations_user_id'
    });
    console.log('✓ Added idx_violations_user_id');
    
    await queryInterface.addIndex('Violations', ['videoId'], {
      name: 'idx_violations_video_id'
    });
    console.log('✓ Added idx_violations_video_id');
    
    await queryInterface.addIndex('Violations', ['createdAt'], {
      name: 'idx_violations_created_at'
    });
    console.log('✓ Added idx_violations_created_at');
    
    await queryInterface.addIndex('Violations', ['challanNumber'], {
      name: 'idx_violations_challan_number',
      unique: true
    });
    console.log('✓ Added idx_violations_challan_number (unique)');
    
    // Compound index for police dashboard (status + created_at ordering)
    await queryInterface.addIndex('Violations', ['status', 'createdAt'], {
      name: 'idx_violations_status_created'
    });
    console.log('✓ Added idx_violations_status_created (compound)');
    
    // Dispute indexes
    await queryInterface.addIndex('Disputes', ['violationId'], {
      name: 'idx_disputes_violation_id'
    });
    console.log('✓ Added idx_disputes_violation_id');
    
    await queryInterface.addIndex('Disputes', ['status'], {
      name: 'idx_disputes_status'
    });
    console.log('✓ Added idx_disputes_status');
    
    await queryInterface.addIndex('Disputes', ['filerId'], {
      name: 'idx_disputes_filer_id'
    });
    console.log('✓ Added idx_disputes_filer_id');
    
    // Payment indexes
    await queryInterface.addIndex('Payments', ['violationId'], {
      name: 'idx_payments_violation_id'
    });
    console.log('✓ Added idx_payments_violation_id');
    
    await queryInterface.addIndex('Payments', ['status'], {
      name: 'idx_payments_status'
    });
    console.log('✓ Added idx_payments_status');
    
    await queryInterface.addIndex('Payments', ['userId'], {
      name: 'idx_payments_user_id'
    });
    console.log('✓ Added idx_payments_user_id');
    
    console.log('✅ All performance indexes added successfully');
  },

  down: async (queryInterface, Sequelize) => {
    console.log('Removing performance indexes...');
    
    await queryInterface.removeIndex('Violations', 'idx_violations_status');
    await queryInterface.removeIndex('Violations', 'idx_violations_user_id');
    await queryInterface.removeIndex('Violations', 'idx_violations_video_id');
    await queryInterface.removeIndex('Violations', 'idx_violations_created_at');
    await queryInterface.removeIndex('Violations', 'idx_violations_challan_number');
    await queryInterface.removeIndex('Violations', 'idx_violations_status_created');
    
    await queryInterface.removeIndex('Disputes', 'idx_disputes_violation_id');
    await queryInterface.removeIndex('Disputes', 'idx_disputes_status');
    await queryInterface.removeIndex('Disputes', 'idx_disputes_filer_id');
    
    await queryInterface.removeIndex('Payments', 'idx_payments_violation_id');
    await queryInterface.removeIndex('Payments', 'idx_payments_status');
    await queryInterface.removeIndex('Payments', 'idx_payments_user_id');
    
    console.log('✅ All performance indexes removed');
  }
};
