const serviceController = require('./serviceController');

exports.getHousekeepingTasks = serviceController.getHousekeepingRequests;
exports.completeTask = serviceController.completeServiceRequest;
exports.updateTask = serviceController.updateServiceRequest;
