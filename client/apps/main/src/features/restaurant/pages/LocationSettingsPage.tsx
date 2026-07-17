import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import toast from 'react-hot-toast';
import { MapPin, Globe, Phone, Map, Navigation2, Trash2, Plus, ExternalLink, Save } from 'lucide-react';

export default function LocationSettingsPage() {
  const queryClient = useQueryClient();

  const { data: locationData, isLoading } = useQuery({
    queryKey: ['adminLocationSettings'],
    queryFn: async () => {
      const res = await api.get('/location');
      return res.data.data;
    }
  });

  const [location, setLocation] = useState<any>({
    address: '', city: '', region: '', country: 'Ghana',
    coordinates: { latitude: 0, longitude: 0 },
    googleMapsUrl: '', googleMapsEmbedUrl: '', whatThreeWordsAddress: '',
    landmarks: [], phone: '', whatsappNumber: '', websiteUrl: ''
  });
  const [branches, setBranches] = useState<any[]>([]);
  const [deliveryZone, setDeliveryZone] = useState<any>({
    radiusKm: 5, description: '', coveredAreas: []
  });

  useEffect(() => {
    if (locationData) {
      if (locationData.location) setLocation(locationData.location);
      if (locationData.branches) setBranches(locationData.branches);
      if (locationData.deliveryZone) setDeliveryZone(locationData.deliveryZone);
    }
  }, [locationData]);

  const updateLocation = useMutation({
    mutationFn: async (payload: any) => {
      return api.put('/admin/settings/location', payload);
    },
    onSuccess: () => {
      toast.success('Location settings saved and live.');
      queryClient.invalidateQueries({ queryKey: ['adminLocationSettings'] });
    },
    onError: () => toast.error('Failed to update location settings')
  });

  const extractCoordinates = useMutation({
    mutationFn: async (url: string) => {
      const res = await api.post('/admin/settings/location/extract-coordinates', { googleMapsUrl: url });
      return res.data.data;
    },
    onSuccess: (data) => {
      setLocation((prev: any) => ({ ...prev, coordinates: { latitude: data.latitude, longitude: data.longitude } }));
      toast.success('Coordinates extracted successfully');
    },
    onError: () => toast.error('Failed to extract coordinates from URL')
  });

  const handleSave = () => {
    updateLocation.mutate({ location, branches, deliveryZone });
  };

  const handleExtractCoords = () => {
    if (location.googleMapsUrl) {
      extractCoordinates.mutate(location.googleMapsUrl);
    } else {
      toast.error('Please paste a Google Maps Direct URL first');
    }
  };

  if (isLoading) {
    return <div className="p-8 animate-pulse text-gray-500">Loading location settings...</div>;
  }

  return (
    <div className="p-8 max-w-5xl mx-auto pb-24">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Location & Directions</h1>
          <p className="text-gray-500 mt-1">Manage your physical location, delivery zones, and multi-branch settings.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={updateLocation.isPending}
          className="bg-red-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-red-700 disabled:opacity-70 flex items-center gap-2"
        >
          <Save size={18} />
          {updateLocation.isPending ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      <div className="space-y-8">
        {/* Main Location */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
            <div className="p-2 bg-red-100 text-red-600 rounded-lg"><MapPin size={20} /></div>
            <h2 className="text-xl font-bold text-gray-800">Main Location</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
                <input type="text" className="w-full border border-gray-300 rounded-lg p-2" value={location.address} onChange={e => setLocation({...location, address: e.target.value})} placeholder="e.g. 123 Metro Street" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                  <input type="text" className="w-full border border-gray-300 rounded-lg p-2" value={location.city} onChange={e => setLocation({...location, city: e.target.value})} placeholder="City" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Region</label>
                  <select className="w-full border border-gray-300 rounded-lg p-2" value={location.region} onChange={e => setLocation({...location, region: e.target.value})}>
                    <option value="">Select Region</option>
                    <option value="Greater Accra">Greater Accra</option>
                    <option value="Central">Central</option>
                    <option value="Ashanti">Ashanti</option>
                    <option value="Western">Western</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
                <input type="text" className="w-full border border-gray-300 rounded-lg p-2" value={location.country} onChange={e => setLocation({...location, country: e.target.value})} placeholder="Ghana" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">what3words Address (Optional)</label>
                <input type="text" className="w-full border border-gray-300 rounded-lg p-2" value={location.whatThreeWordsAddress} onChange={e => setLocation({...location, whatThreeWordsAddress: e.target.value})} placeholder="///filled.count.soap" />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Google Maps Direct URL</label>
                <div className="flex gap-2">
                  <input type="text" className="w-full border border-gray-300 rounded-lg p-2" value={location.googleMapsUrl} onChange={e => setLocation({...location, googleMapsUrl: e.target.value})} placeholder="https://maps.google.com/?q=..." />
                  <button onClick={handleExtractCoords} type="button" className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-200 shrink-0">
                    Extract Coords
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
                  <input type="number" step="any" className="w-full border border-gray-300 rounded-lg p-2" value={location.coordinates.latitude} onChange={e => setLocation({...location, coordinates: {...location.coordinates, latitude: parseFloat(e.target.value)}})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                  <input type="number" step="any" className="w-full border border-gray-300 rounded-lg p-2" value={location.coordinates.longitude} onChange={e => setLocation({...location, coordinates: {...location.coordinates, longitude: parseFloat(e.target.value)}})} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Google Maps Embed URL</label>
                <input type="text" className="w-full border border-gray-300 rounded-lg p-2" value={location.googleMapsEmbedUrl} onChange={e => setLocation({...location, googleMapsEmbedUrl: e.target.value})} placeholder="https://www.google.com/maps/embed?pb=..." />
                <p className="text-xs text-gray-500 mt-1">Get this from Google Maps &gt; Share &gt; Embed a map &gt; src attribute URL</p>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-gray-100 pt-6">
            <h3 className="font-semibold text-gray-800 mb-4">Contact Info & Landmarks</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Restaurant Phone</label>
                  <input type="text" className="w-full border border-gray-300 rounded-lg p-2" value={location.phone} onChange={e => setLocation({...location, phone: e.target.value})} placeholder="e.g. 0541234567" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp Number</label>
                  <input type="text" className="w-full border border-gray-300 rounded-lg p-2" value={location.whatsappNumber} onChange={e => setLocation({...location, whatsappNumber: e.target.value})} placeholder="e.g. +233541234567" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Website URL</label>
                  <input type="text" className="w-full border border-gray-300 rounded-lg p-2" value={location.websiteUrl} onChange={e => setLocation({...location, websiteUrl: e.target.value})} placeholder="https://..." />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Landmarks (Max 6)</label>
                <div className="space-y-2">
                  {location.landmarks.map((l: string, idx: number) => (
                    <div key={idx} className="flex gap-2">
                      <input type="text" className="flex-1 border border-gray-300 rounded-lg p-2" value={l} onChange={e => {
                        const newL = [...location.landmarks];
                        newL[idx] = e.target.value;
                        setLocation({...location, landmarks: newL});
                      }} />
                      <button type="button" onClick={() => {
                        const newL = [...location.landmarks];
                        newL.splice(idx, 1);
                        setLocation({...location, landmarks: newL});
                      }} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 size={18} /></button>
                    </div>
                  ))}
                  {location.landmarks.length < 6 && (
                    <button type="button" onClick={() => setLocation({...location, landmarks: [...location.landmarks, '']})} className="text-red-600 font-medium text-sm flex items-center gap-1 hover:underline">
                      <Plus size={16} /> Add Landmark
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Delivery Zone */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
            <div className="p-2 bg-red-100 text-red-600 rounded-lg"><Navigation2 size={20} /></div>
            <h2 className="text-xl font-bold text-gray-800">Delivery Zone</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Radius (km)</label>
                <input type="number" className="w-full border border-gray-300 rounded-lg p-2" value={deliveryZone.radiusKm} onChange={e => setDeliveryZone({...deliveryZone, radiusKm: parseFloat(e.target.value)})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Zone Description</label>
                <textarea className="w-full border border-gray-300 rounded-lg p-2 h-24" value={deliveryZone.description} onChange={e => setDeliveryZone({...deliveryZone, description: e.target.value})} placeholder="We deliver within 5km of our main location..." />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Covered Areas</label>
              <div className="space-y-2">
                {deliveryZone.coveredAreas.map((a: string, idx: number) => (
                  <div key={idx} className="flex gap-2">
                    <input type="text" className="flex-1 border border-gray-300 rounded-lg p-2" value={a} onChange={e => {
                      const newA = [...deliveryZone.coveredAreas];
                      newA[idx] = e.target.value;
                      setDeliveryZone({...deliveryZone, coveredAreas: newA});
                    }} />
                    <button type="button" onClick={() => {
                      const newA = [...deliveryZone.coveredAreas];
                      newA.splice(idx, 1);
                      setDeliveryZone({...deliveryZone, coveredAreas: newA});
                    }} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 size={18} /></button>
                  </div>
                ))}
                <button type="button" onClick={() => setDeliveryZone({...deliveryZone, coveredAreas: [...deliveryZone.coveredAreas, '']})} className="text-red-600 font-medium text-sm flex items-center gap-1 hover:underline">
                  <Plus size={16} /> Add Area
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Branches */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
            <div className="p-2 bg-red-100 text-red-600 rounded-lg"><Globe size={20} /></div>
            <h2 className="text-xl font-bold text-gray-800">Additional Branches</h2>
          </div>
          <div className="space-y-4">
            {branches.map((branch, idx) => (
              <div key={idx} className="border border-gray-200 rounded-xl p-4 relative">
                <button type="button" onClick={() => {
                  const newB = [...branches];
                  newB.splice(idx, 1);
                  setBranches(newB);
                }} className="absolute top-4 right-4 p-2 text-red-500 hover:bg-red-50 rounded-lg">
                  <Trash2 size={18} />
                </button>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Branch Name</label>
                    <input type="text" className="w-full border border-gray-300 rounded p-1 text-sm" value={branch.name} onChange={e => {
                      const newB = [...branches]; newB[idx].name = e.target.value; setBranches(newB);
                    }} placeholder="Metro Kitchen - East Legon" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Address</label>
                    <input type="text" className="w-full border border-gray-300 rounded p-1 text-sm" value={branch.address} onChange={e => {
                      const newB = [...branches]; newB[idx].address = e.target.value; setBranches(newB);
                    }} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">City</label>
                    <input type="text" className="w-full border border-gray-300 rounded p-1 text-sm" value={branch.city} onChange={e => {
                      const newB = [...branches]; newB[idx].city = e.target.value; setBranches(newB);
                    }} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Phone</label>
                    <input type="text" className="w-full border border-gray-300 rounded p-1 text-sm" value={branch.phone} onChange={e => {
                      const newB = [...branches]; newB[idx].phone = e.target.value; setBranches(newB);
                    }} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Operating Hours Summary</label>
                    <input type="text" className="w-full border border-gray-300 rounded p-1 text-sm" value={branch.operatingHoursSummary} onChange={e => {
                      const newB = [...branches]; newB[idx].operatingHoursSummary = e.target.value; setBranches(newB);
                    }} placeholder="Mon-Sat 8am-10pm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Google Maps Direct URL</label>
                    <input type="text" className="w-full border border-gray-300 rounded p-1 text-sm" value={branch.googleMapsUrl} onChange={e => {
                      const newB = [...branches]; newB[idx].googleMapsUrl = e.target.value; setBranches(newB);
                    }} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Coordinates</label>
                    <div className="flex gap-2">
                      <input type="number" step="any" className="w-full border border-gray-300 rounded p-1 text-sm" placeholder="Lat" value={branch.coordinates.latitude} onChange={e => {
                        const newB = [...branches]; newB[idx].coordinates.latitude = parseFloat(e.target.value); setBranches(newB);
                      }} />
                      <input type="number" step="any" className="w-full border border-gray-300 rounded p-1 text-sm" placeholder="Lng" value={branch.coordinates.longitude} onChange={e => {
                        const newB = [...branches]; newB[idx].coordinates.longitude = parseFloat(e.target.value); setBranches(newB);
                      }} />
                    </div>
                  </div>
                  <div className="flex items-end">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={branch.isOpen} onChange={e => {
                        const newB = [...branches]; newB[idx].isOpen = e.target.checked; setBranches(newB);
                      }} className="rounded border-gray-300 text-red-600 focus:ring-red-500" />
                      <span className="text-sm font-medium text-gray-700">Currently Open</span>
                    </label>
                  </div>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => setBranches([...branches, {
              name: '', address: '', city: '', coordinates: { latitude: 0, longitude: 0 },
              googleMapsUrl: '', phone: '', isOpen: true, operatingHoursSummary: ''
            }])} className="border-2 border-dashed border-gray-300 rounded-xl p-4 w-full text-center text-gray-500 font-medium hover:bg-gray-50 hover:text-red-600 transition-colors">
              + Add Branch
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
