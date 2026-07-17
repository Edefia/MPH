import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import toast from 'react-hot-toast';
import { MapPin, Trash2, Plus, Save, Navigation2, Globe } from 'lucide-react';
import '../RestaurantPages.css';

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
    mutationFn: async (payload: any) => api.put('/admin/settings/location', payload),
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
      setLocation((prev: any) => ({
        ...prev,
        coordinates: { latitude: data.latitude, longitude: data.longitude }
      }));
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
    return (
      <div className="rp-page">
        <div className="rp-empty-sm">Loading location settings...</div>
      </div>
    );
  }

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Location & Directions</h1>
          <p className="rp-page-subtitle">Manage your physical location, delivery zones, and multi-branch settings.</p>
        </div>
        <div className="rp-header-actions">
          <button
            className="rp-btn rp-btn--primary"
            onClick={handleSave}
            disabled={updateLocation.isPending}
          >
            <Save size={16} />
            {updateLocation.isPending ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      <div className="rp-stack">
        {/* Main Location */}
        <div className="rp-card">
          <div className="rp-card-header">
            <h2 className="rp-card-title">
              <MapPin size={18} className="rp-icon-gold" /> Main Location
            </h2>
          </div>
          <div className="rp-card-body">
            <div className="rp-form-row" style={{ marginBottom: 'var(--space-5)' }}>
              <div className="rp-stack" style={{ gap: 'var(--space-4)' }}>
                <div className="rp-form-group">
                  <label className="rp-label">Street Address</label>
                  <input
                    type="text"
                    className="rp-input"
                    value={location.address}
                    onChange={(e) => setLocation({ ...location, address: e.target.value })}
                    placeholder="e.g. 123 Metro Street"
                  />
                </div>
                <div className="rp-form-row">
                  <div className="rp-form-group">
                    <label className="rp-label">City</label>
                    <input
                      type="text"
                      className="rp-input"
                      value={location.city}
                      onChange={(e) => setLocation({ ...location, city: e.target.value })}
                      placeholder="City"
                    />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label">Region</label>
                    <select
                      className="rp-input"
                      value={location.region}
                      onChange={(e) => setLocation({ ...location, region: e.target.value })}
                    >
                      <option value="">Select Region</option>
                      <option value="Greater Accra">Greater Accra</option>
                      <option value="Central">Central</option>
                      <option value="Ashanti">Ashanti</option>
                      <option value="Western">Western</option>
                    </select>
                  </div>
                </div>
                <div className="rp-form-group">
                  <label className="rp-label">Country</label>
                  <input
                    type="text"
                    className="rp-input"
                    value={location.country}
                    onChange={(e) => setLocation({ ...location, country: e.target.value })}
                    placeholder="Ghana"
                  />
                </div>
                <div className="rp-form-group">
                  <label className="rp-label">what3words Address (Optional)</label>
                  <input
                    type="text"
                    className="rp-input"
                    value={location.whatThreeWordsAddress}
                    onChange={(e) => setLocation({ ...location, whatThreeWordsAddress: e.target.value })}
                    placeholder="///filled.count.soap"
                  />
                </div>
              </div>

              <div className="rp-stack" style={{ gap: 'var(--space-4)' }}>
                <div className="rp-form-group">
                  <label className="rp-label">Google Maps Direct URL</label>
                  <div className="rp-dynamic-row">
                    <input
                      type="text"
                      className="rp-input"
                      value={location.googleMapsUrl}
                      onChange={(e) => setLocation({ ...location, googleMapsUrl: e.target.value })}
                      placeholder="https://maps.google.com/?q=..."
                    />
                    <button
                      type="button"
                      className="rp-btn rp-btn--outline rp-btn--sm"
                      onClick={handleExtractCoords}
                      disabled={extractCoordinates.isPending}
                    >
                      Extract Coords
                    </button>
                  </div>
                </div>
                <div className="rp-form-row">
                  <div className="rp-form-group">
                    <label className="rp-label">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      className="rp-input"
                      value={location.coordinates.latitude}
                      onChange={(e) => setLocation({
                        ...location,
                        coordinates: { ...location.coordinates, latitude: parseFloat(e.target.value) }
                      })}
                    />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      className="rp-input"
                      value={location.coordinates.longitude}
                      onChange={(e) => setLocation({
                        ...location,
                        coordinates: { ...location.coordinates, longitude: parseFloat(e.target.value) }
                      })}
                    />
                  </div>
                </div>
                <div className="rp-form-group">
                  <label className="rp-label">Google Maps Embed URL</label>
                  <input
                    type="text"
                    className="rp-input"
                    value={location.googleMapsEmbedUrl}
                    onChange={(e) => setLocation({ ...location, googleMapsEmbedUrl: e.target.value })}
                    placeholder="https://www.google.com/maps/embed?pb=..."
                  />
                  <p className="rp-hint">Get this from Google Maps &gt; Share &gt; Embed a map &gt; src attribute URL</p>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 'var(--space-5)' }}>
              <h3 className="rp-detail-section-title">Contact Info & Landmarks</h3>
              <div className="rp-form-row">
                <div className="rp-stack" style={{ gap: 'var(--space-4)' }}>
                  <div className="rp-form-group">
                    <label className="rp-label">Restaurant Phone</label>
                    <input
                      type="text"
                      className="rp-input"
                      value={location.phone}
                      onChange={(e) => setLocation({ ...location, phone: e.target.value })}
                      placeholder="e.g. 0541234567"
                    />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label">WhatsApp Number</label>
                    <input
                      type="text"
                      className="rp-input"
                      value={location.whatsappNumber}
                      onChange={(e) => setLocation({ ...location, whatsappNumber: e.target.value })}
                      placeholder="e.g. +233541234567"
                    />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label">Website URL</label>
                    <input
                      type="text"
                      className="rp-input"
                      value={location.websiteUrl}
                      onChange={(e) => setLocation({ ...location, websiteUrl: e.target.value })}
                      placeholder="https://..."
                    />
                  </div>
                </div>

                <div className="rp-dynamic-section">
                  <div className="rp-dynamic-header">
                    <span className="rp-label">Landmarks (Max 6)</span>
                    {location.landmarks.length < 6 && (
                      <button
                        type="button"
                        className="rp-btn rp-btn--outline rp-btn--sm"
                        onClick={() => setLocation({ ...location, landmarks: [...location.landmarks, ''] })}
                      >
                        <Plus size={14} /> Add
                      </button>
                    )}
                  </div>
                  {location.landmarks.map((l: string, idx: number) => (
                    <div key={idx} className="rp-dynamic-row">
                      <input
                        type="text"
                        className="rp-input"
                        value={l}
                        onChange={(e) => {
                          const next = [...location.landmarks];
                          next[idx] = e.target.value;
                          setLocation({ ...location, landmarks: next });
                        }}
                      />
                      <button
                        type="button"
                        className="rp-icon-btn rp-icon-btn--danger"
                        onClick={() => {
                          const next = [...location.landmarks];
                          next.splice(idx, 1);
                          setLocation({ ...location, landmarks: next });
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  {location.landmarks.length === 0 && (
                    <p className="rp-hint">No landmarks added yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Delivery Zone */}
        <div className="rp-card">
          <div className="rp-card-header">
            <h2 className="rp-card-title">
              <Navigation2 size={18} className="rp-icon-gold" /> Delivery Zone
            </h2>
          </div>
          <div className="rp-card-body">
            <div className="rp-form-row">
              <div className="rp-stack" style={{ gap: 'var(--space-4)' }}>
                <div className="rp-form-group">
                  <label className="rp-label">Delivery Radius (km)</label>
                  <input
                    type="number"
                    className="rp-input"
                    value={deliveryZone.radiusKm}
                    onChange={(e) => setDeliveryZone({ ...deliveryZone, radiusKm: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="rp-form-group">
                  <label className="rp-label">Zone Description</label>
                  <textarea
                    className="rp-input rp-textarea"
                    rows={4}
                    value={deliveryZone.description}
                    onChange={(e) => setDeliveryZone({ ...deliveryZone, description: e.target.value })}
                    placeholder="We deliver within 5km of our main location..."
                  />
                </div>
              </div>

              <div className="rp-dynamic-section">
                <div className="rp-dynamic-header">
                  <span className="rp-label">Covered Areas</span>
                  <button
                    type="button"
                    className="rp-btn rp-btn--outline rp-btn--sm"
                    onClick={() => setDeliveryZone({
                      ...deliveryZone,
                      coveredAreas: [...deliveryZone.coveredAreas, '']
                    })}
                  >
                    <Plus size={14} /> Add
                  </button>
                </div>
                {deliveryZone.coveredAreas.map((a: string, idx: number) => (
                  <div key={idx} className="rp-dynamic-row">
                    <input
                      type="text"
                      className="rp-input"
                      value={a}
                      onChange={(e) => {
                        const next = [...deliveryZone.coveredAreas];
                        next[idx] = e.target.value;
                        setDeliveryZone({ ...deliveryZone, coveredAreas: next });
                      }}
                    />
                    <button
                      type="button"
                      className="rp-icon-btn rp-icon-btn--danger"
                      onClick={() => {
                        const next = [...deliveryZone.coveredAreas];
                        next.splice(idx, 1);
                        setDeliveryZone({ ...deliveryZone, coveredAreas: next });
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                {deliveryZone.coveredAreas.length === 0 && (
                  <p className="rp-hint">No covered areas listed yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Branches */}
        <div className="rp-card">
          <div className="rp-card-header">
            <h2 className="rp-card-title">
              <Globe size={18} className="rp-icon-gold" /> Additional Branches
            </h2>
          </div>
          <div className="rp-card-body">
            {branches.map((branch, idx) => (
              <div key={idx} className="rp-branch-card">
                <button
                  type="button"
                  className="rp-icon-btn rp-icon-btn--danger"
                  onClick={() => {
                    const next = [...branches];
                    next.splice(idx, 1);
                    setBranches(next);
                  }}
                >
                  <Trash2 size={16} />
                </button>
                <div className="rp-form-row">
                  <div className="rp-form-group">
                    <label className="rp-label">Branch Name</label>
                    <input
                      type="text"
                      className="rp-input"
                      value={branch.name}
                      onChange={(e) => {
                        const next = [...branches];
                        next[idx].name = e.target.value;
                        setBranches(next);
                      }}
                      placeholder="Metro Kitchen - East Legon"
                    />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label">Address</label>
                    <input
                      type="text"
                      className="rp-input"
                      value={branch.address}
                      onChange={(e) => {
                        const next = [...branches];
                        next[idx].address = e.target.value;
                        setBranches(next);
                      }}
                    />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label">City</label>
                    <input
                      type="text"
                      className="rp-input"
                      value={branch.city}
                      onChange={(e) => {
                        const next = [...branches];
                        next[idx].city = e.target.value;
                        setBranches(next);
                      }}
                    />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label">Phone</label>
                    <input
                      type="text"
                      className="rp-input"
                      value={branch.phone}
                      onChange={(e) => {
                        const next = [...branches];
                        next[idx].phone = e.target.value;
                        setBranches(next);
                      }}
                    />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label">Operating Hours Summary</label>
                    <input
                      type="text"
                      className="rp-input"
                      value={branch.operatingHoursSummary}
                      onChange={(e) => {
                        const next = [...branches];
                        next[idx].operatingHoursSummary = e.target.value;
                        setBranches(next);
                      }}
                      placeholder="Mon-Sat 8am-10pm"
                    />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label">Google Maps Direct URL</label>
                    <input
                      type="text"
                      className="rp-input"
                      value={branch.googleMapsUrl}
                      onChange={(e) => {
                        const next = [...branches];
                        next[idx].googleMapsUrl = e.target.value;
                        setBranches(next);
                      }}
                    />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label">Coordinates</label>
                    <div className="rp-form-row">
                      <input
                        type="number"
                        step="any"
                        className="rp-input"
                        placeholder="Lat"
                        value={branch.coordinates.latitude}
                        onChange={(e) => {
                          const next = [...branches];
                          next[idx].coordinates.latitude = parseFloat(e.target.value);
                          setBranches(next);
                        }}
                      />
                      <input
                        type="number"
                        step="any"
                        className="rp-input"
                        placeholder="Lng"
                        value={branch.coordinates.longitude}
                        onChange={(e) => {
                          const next = [...branches];
                          next[idx].coordinates.longitude = parseFloat(e.target.value);
                          setBranches(next);
                        }}
                      />
                    </div>
                  </div>
                  <div className="rp-form-group" style={{ justifyContent: 'flex-end' }}>
                    <label className="rp-check-label">
                      <input
                        type="checkbox"
                        checked={branch.isOpen}
                        onChange={(e) => {
                          const next = [...branches];
                          next[idx].isOpen = e.target.checked;
                          setBranches(next);
                        }}
                      />
                      Currently Open
                    </label>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              className="rp-dashed-btn"
              onClick={() => setBranches([...branches, {
                name: '', address: '', city: '', coordinates: { latitude: 0, longitude: 0 },
                googleMapsUrl: '', phone: '', isOpen: true, operatingHoursSummary: ''
              }])}
            >
              + Add Branch
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
