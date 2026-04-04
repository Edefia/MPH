import mongoose from 'mongoose';
import { Room, Bed, TenantRecord, Allocation, MaintenanceRequest, Complaint } from './hostel.model.js';
import { RoomStatus, BedStatus, TenantStatus, MaintenanceStatus } from '../../shared/config/constants.js';
import { eventBus, SystemEvents } from '../../shared/events/eventBus.js';
import { createAuditLog } from '../../shared/middleware/audit.js';
import { logger } from '../../shared/utils/logger.js';
import { AppError, NotFoundError, ConflictError, BadRequestError } from '../../shared/middleware/errorHandler.js';
import type { CreateRoomInput, UpdateRoomInput, AllocateTenantInput, CreateMaintenanceInput, CreateComplaintInput } from './hostel.validation.js';
import type { PaginationQuery } from '../../shared/utils/pagination.js';
import { paginationMeta } from '../../shared/utils/pagination.js';

class HostelService {
  // ─── Rooms ──────────────────────────────────────────────
  async createRoom(input: CreateRoomInput, userId: string) {
    const existing = await Room.findOne({ number: input.number, isDeleted: false });
    if (existing) throw ConflictError(`Room ${input.number} already exists`);
    const room = await Room.create(input);
    await createAuditLog({ userId, action: 'room.create', resource: 'rooms', resourceId: room._id.toString(), details: input });
    return room;
  }

  async getRooms(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = { isDeleted: false };
    if (filters.status) query.status = filters.status;
    if (filters.floor) query.floor = parseInt(filters.floor);
    if (filters.type) query.type = filters.type;
    const [rooms, total] = await Promise.all([
      Room.find(query).sort(pagination.sort).skip(pagination.skip).limit(pagination.limit),
      Room.countDocuments(query),
    ]);
    return { rooms, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async getRoomById(id: string) {
    const room = await Room.findOne({ _id: id, isDeleted: false });
    if (!room) throw NotFoundError('Room');
    const beds = await Bed.find({ room: id, isDeleted: false }).populate('tenant', 'firstName lastName email');
    return { room, beds };
  }

  async updateRoom(id: string, input: UpdateRoomInput, userId: string) {
    const room = await Room.findOneAndUpdate({ _id: id, isDeleted: false }, input, { new: true, runValidators: true });
    if (!room) throw NotFoundError('Room');
    await createAuditLog({ userId, action: 'room.update', resource: 'rooms', resourceId: id, details: input });
    return room;
  }

  async deleteRoom(id: string, userId: string) {
    const room = await Room.findOneAndUpdate({ _id: id, isDeleted: false }, { isDeleted: true, deletedAt: new Date() }, { new: true });
    if (!room) throw NotFoundError('Room');
    await createAuditLog({ userId, action: 'room.delete', resource: 'rooms', resourceId: id });
    return room;
  }

  // ─── Beds ───────────────────────────────────────────────
  async createBed(roomId: string, label: string, userId: string) {
    const room = await Room.findOne({ _id: roomId, isDeleted: false });
    if (!room) throw NotFoundError('Room');
    const existingBed = await Bed.findOne({ room: roomId, label, isDeleted: false });
    if (existingBed) throw ConflictError(`Bed ${label} already exists in room ${room.number}`);
    const bed = await Bed.create({ room: roomId, label });
    await createAuditLog({ userId, action: 'bed.create', resource: 'beds', resourceId: bed._id.toString() });
    return bed;
  }

  async getBedsInRoom(roomId: string) {
    return Bed.find({ room: roomId, isDeleted: false }).populate('tenant', 'firstName lastName email phone');
  }

  // ─── Allocations ────────────────────────────────────────
  async allocateTenant(input: AllocateTenantInput, allocatedBy: string) {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
      // Check bed availability with lock
      const bed = await Bed.findOne({ _id: input.bedId, room: input.roomId, isDeleted: false }).session(session);
      if (!bed) throw NotFoundError('Bed');
      if (bed.status !== BedStatus.AVAILABLE) throw ConflictError('This bed is not available');

      // Check if user already has active allocation
      const existingAllocation = await Allocation.findOne({ tenant: input.userId, status: 'active' }).session(session);
      if (existingAllocation) throw ConflictError('User already has an active room allocation');

      // Update bed status
      bed.status = BedStatus.OCCUPIED;
      bed.tenant = new mongoose.Types.ObjectId(input.userId);
      await bed.save({ session });

      // Create tenant record
      const tenantRecord = await TenantRecord.create([{
        user: input.userId,
        room: input.roomId,
        bed: input.bedId,
        status: TenantStatus.CHECKED_IN,
        checkInDate: new Date(),
        expectedCheckOut: input.expectedCheckOut ? new Date(input.expectedCheckOut) : null,
        emergencyContact: input.emergencyContact,
        notes: input.notes,
      }], { session });

      // Create allocation
      const allocation = await Allocation.create([{
        tenant: input.userId,
        room: input.roomId,
        bed: input.bedId,
        allocatedBy,
      }], { session });

      // Update room status if fully occupied
      const availableBeds = await Bed.countDocuments({ room: input.roomId, status: BedStatus.AVAILABLE, isDeleted: false }).session(session);
      if (availableBeds === 0) {
        await Room.findByIdAndUpdate(input.roomId, { status: RoomStatus.OCCUPIED }, { session });
      }

      await session.commitTransaction();

      eventBus.publish(SystemEvents.ROOM_ALLOCATED, {
        userId: input.userId, roomId: input.roomId, bedId: input.bedId, allocatedBy,
      });

      await createAuditLog({ userId: allocatedBy, action: 'tenant.allocate', resource: 'allocations', details: input });

      return { allocation: allocation[0], tenantRecord: tenantRecord[0] };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async deallocateTenant(allocationId: string, userId: string) {
    const allocation = await Allocation.findOne({ _id: allocationId, status: 'active' });
    if (!allocation) throw NotFoundError('Active allocation');

    allocation.status = 'ended';
    allocation.endDate = new Date();
    await allocation.save();

    // Free the bed
    await Bed.findByIdAndUpdate(allocation.bed, { status: BedStatus.AVAILABLE, tenant: null });

    // Update tenant record
    await TenantRecord.findOneAndUpdate(
      { user: allocation.tenant, room: allocation.room, bed: allocation.bed, status: { $nin: [TenantStatus.CHECKED_OUT] } },
      { status: TenantStatus.CHECKED_OUT, checkOutDate: new Date() }
    );

    // Update room status
    await Room.findByIdAndUpdate(allocation.room, { status: RoomStatus.AVAILABLE });

    eventBus.publish(SystemEvents.TENANT_CHECKED_OUT, { userId: allocation.tenant, roomId: allocation.room });
    eventBus.publish(SystemEvents.ROOM_DEALLOCATED, { roomId: allocation.room, bedId: allocation.bed });

    await createAuditLog({ userId, action: 'tenant.deallocate', resource: 'allocations', resourceId: allocationId });

    return allocation;
  }

  async getAllocations(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = {};
    if (filters.status) query.status = filters.status;
    if (filters.roomId) query.room = filters.roomId;
    const [allocations, total] = await Promise.all([
      Allocation.find(query)
        .populate('tenant', 'firstName lastName email phone')
        .populate('room', 'number floor type')
        .populate('bed', 'label')
        .sort(pagination.sort).skip(pagination.skip).limit(pagination.limit),
      Allocation.countDocuments(query),
    ]);
    return { allocations, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  // ─── Tenants ────────────────────────────────────────────
  async getTenants(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = { isDeleted: false };
    if (filters.status) query.status = filters.status;
    const [tenants, total] = await Promise.all([
      TenantRecord.find(query)
        .populate('user', 'firstName lastName email phone avatar')
        .populate('room', 'number floor type')
        .populate('bed', 'label')
        .sort(pagination.sort).skip(pagination.skip).limit(pagination.limit),
      TenantRecord.countDocuments(query),
    ]);
    return { tenants, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async updateTenantStatus(id: string, status: TenantStatus, userId: string) {
    const tenant = await TenantRecord.findById(id);
    if (!tenant) throw NotFoundError('Tenant record');
    tenant.status = status;
    if (status === TenantStatus.CHECKED_IN) tenant.checkInDate = new Date();
    if (status === TenantStatus.CHECKED_OUT) tenant.checkOutDate = new Date();
    await tenant.save();
    await createAuditLog({ userId, action: 'tenant.status_update', resource: 'tenants', resourceId: id, details: { status } });
    return tenant;
  }

  // ─── Maintenance ────────────────────────────────────────
  async createMaintenance(input: CreateMaintenanceInput, tenantId: string) {
    const request = await MaintenanceRequest.create({ room: input.roomId, tenant: tenantId, issue: input.issue, description: input.description, priority: input.priority, images: input.images });
    eventBus.publish(SystemEvents.MAINTENANCE_CREATED, { requestId: request._id, roomId: input.roomId, priority: input.priority });
    return request;
  }

  async getMaintenanceRequests(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = {};
    if (filters.status) query.status = filters.status;
    if (filters.priority) query.priority = filters.priority;
    if (filters.roomId) query.room = filters.roomId;
    const [requests, total] = await Promise.all([
      MaintenanceRequest.find(query).populate('room', 'number floor').populate('tenant', 'firstName lastName').populate('assignedTo', 'firstName lastName')
        .sort(pagination.sort).skip(pagination.skip).limit(pagination.limit),
      MaintenanceRequest.countDocuments(query),
    ]);
    return { requests, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async updateMaintenanceStatus(id: string, status: MaintenanceStatus, resolution: string, userId: string) {
    const request = await MaintenanceRequest.findByIdAndUpdate(id, { status, resolution, ...(status === MaintenanceStatus.IN_PROGRESS ? { assignedTo: userId } : {}) }, { new: true });
    if (!request) throw NotFoundError('Maintenance request');
    eventBus.publish(SystemEvents.MAINTENANCE_UPDATED, { requestId: id, status });
    return request;
  }

  // ─── Complaints ─────────────────────────────────────────
  async createComplaint(input: CreateComplaintInput, tenantId: string) {
    const complaint = await Complaint.create({ tenant: tenantId, ...input });
    eventBus.publish(SystemEvents.COMPLAINT_FILED, { complaintId: complaint._id, category: input.category });
    return complaint;
  }

  async getComplaints(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = {};
    if (filters.status) query.status = filters.status;
    if (filters.category) query.category = filters.category;
    const [complaints, total] = await Promise.all([
      Complaint.find(query).populate('tenant', 'firstName lastName email').populate('resolvedBy', 'firstName lastName')
        .sort(pagination.sort).skip(pagination.skip).limit(pagination.limit),
      Complaint.countDocuments(query),
    ]);
    return { complaints, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async resolveComplaint(id: string, resolution: string, userId: string) {
    const complaint = await Complaint.findByIdAndUpdate(id, { status: 'resolved', resolution, resolvedBy: userId }, { new: true });
    if (!complaint) throw NotFoundError('Complaint');
    return complaint;
  }

  // ─── Dashboard Stats ───────────────────────────────────
  async getStats() {
    const [totalRooms, occupiedRooms, availableRooms, totalBeds, occupiedBeds, activeTenants, openMaintenance, openComplaints] = await Promise.all([
      Room.countDocuments({ isDeleted: false }),
      Room.countDocuments({ status: RoomStatus.OCCUPIED, isDeleted: false }),
      Room.countDocuments({ status: RoomStatus.AVAILABLE, isDeleted: false }),
      Bed.countDocuments({ isDeleted: false }),
      Bed.countDocuments({ status: BedStatus.OCCUPIED, isDeleted: false }),
      TenantRecord.countDocuments({ status: { $in: [TenantStatus.ACTIVE, TenantStatus.CHECKED_IN] }, isDeleted: false }),
      MaintenanceRequest.countDocuments({ status: { $in: [MaintenanceStatus.OPEN, MaintenanceStatus.IN_PROGRESS] } }),
      Complaint.countDocuments({ status: { $in: ['open', 'investigating'] } }),
    ]);

    return {
      rooms: { total: totalRooms, occupied: occupiedRooms, available: availableRooms },
      beds: { total: totalBeds, occupied: occupiedBeds, available: totalBeds - occupiedBeds },
      tenants: { active: activeTenants },
      maintenance: { open: openMaintenance },
      complaints: { open: openComplaints },
      occupancyRate: totalBeds > 0 ? ((occupiedBeds / totalBeds) * 100).toFixed(1) : '0',
    };
  }
}

export const hostelService = new HostelService();
