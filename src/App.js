import './App.css';
import Select from 'react-select';
import React, {useState, useMemo} from 'react';
import jsonData from './eto_ux_interview_data.json';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Legend,
  Tooltip, ResponsiveContainer
} from 'recharts';

function App() {
  
  const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899'];
  const [selectedAffiliations, setSelectedAffiliations] = useState([]);

  // Prepare the unique list of affiliations for the dropdown
  // useMemo so this only runs once on load
  const affiliationOptions = useMemo(() => {
    const unique = [...new Set(jsonData.map(item => item.author_affiliation))];
    return unique
        .filter(Boolean) // Remove null/undefined
        .sort()
        .map(aff => ({ value: aff, label: aff }))
        // slicing it down to 100 for performance reasons
        .slice(0, 100);
  }, [jsonData]);

  // data set that may or may not be filtered by affiliation
  const filteredData = useMemo(() => {
    // If no filters selected, show everything
    if (selectedAffiliations.length === 0) return jsonData;

    // Get just the string values from the react-select objects
    const selectedValues = selectedAffiliations.map(option => option.value);

    return jsonData.filter(item =>
        selectedValues.includes(item.author_affiliation)
    );
  }, [selectedAffiliations, jsonData]);
  
  const publicationCountData = useMemo(() => {
    const counts = filteredData.reduce((acc, item) => {
      const year = new Date(item.created).getFullYear().toString();
      acc[year] = (acc[year] || 0) + 1;
      return acc;
    }, {});

    // Convert object to sorted array
    return Object.keys(counts)
        .map(year => ({ year, count: counts[year] }))
        .sort((a, b) => a.year.localeCompare(b.year));
  }, [filteredData]);

  const { labelTrendData, topLabels } = useMemo(() => {
    const yearMap = {}; // { "2021": { "cs.AI": 5, "hep-ph": 2 }, "2022": {...} }
    const totalCounts = {}; // To find the most frequent labels

    filteredData.forEach(item => {
      const year = new Date(item.created).getFullYear().toString();
      if (!yearMap[year]) yearMap[year] = {};

      item.subject_labels.forEach(label => {
        // Increment year-specific count
        yearMap[year][label] = (yearMap[year][label] || 0) + 1;
        // Increment total count (for ranking)
        totalCounts[label] = (totalCounts[label] || 0) + 1;
      });
    });

    // Pick top 7 most frequent labels to avoid overwhelm
    const sortedLabels = Object.entries(totalCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 7)
        .map(([label]) => label);

    const formattedData = Object.keys(yearMap)
        .sort()
        .map(year => ({
          year,
          ...yearMap[year]
        }));

    return { labelTrendData: formattedData, topLabels: sortedLabels };
  }, [filteredData]);

  return (
    <div className="App">
        <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
          <h1>Research Activity Tracker</h1>
          <div style={{ marginBottom: '30px', color: 'black' }}>
            <label style={{color: 'white'}}>Filter by University/Affiliation:</label>
            <Select
                isMulti
                options={affiliationOptions}
                onChange={(selected) => setSelectedAffiliations(selected || [])}
                placeholder="Type or scroll to select affiliations..."
                isSearchable={true}
                style={{ marginTop: '10px' }}
            />
          </div>

          <div className="box">
            <div style={{ display: 'grid', gap: '10px', width: '35%', height: '600px', overflowY: 'scroll' }}>
              <strong>Showing {filteredData.length} results</strong>
              {filteredData.slice(0, 100).map(paper => (
                  <div key={paper.id} style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px' }}>
                    <h3 style={{ margin: '0 0 10px 0' }}>{paper.id}</h3>
                    <p><strong>Affiliation:</strong> {paper.author_affiliation}</p>
                    <p><strong>Date:</strong> {new Date(paper.created).toLocaleDateString()}</p>
                    <div>
                      {paper.subject_labels.map(label => (
                          <span key={label} style={{
                            background: '#e0e0e0',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            marginRight: '5px',
                            fontSize: '0.8rem',
                            color: 'black'
                          }}>
                  {label}
                </span>
                      ))}
                    </div>
                  </div>
              ))}
            </div>

          <div style={{
            background: '#fff',
            padding: '20px',
            width: '65%',
            borderRadius: '12px',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
            marginBottom: '40px',
            border: '1px solid #eee',
            color: 'black'
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '30px' }}>
              <section style={{ background: 'white', padding: '25px', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
                <h2 style={{ fontSize: '1.1rem', marginBottom: '20px' }}>Top Subject Trends (Frequency over Years)</h2>
                <div style={{ width: '100%', height: 350 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={labelTrendData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                      <XAxis style={{fontSize: '.9rem'}} dataKey="year" axisLine={false} tickLine={false} tick={{fill: '#6b7280'}} />
                      <YAxis style={{fontSize: '.9rem'}} axisLine={false} tickLine={false} tick={{fill: '#6b7280'}} />
                      <Tooltip
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                      />
                      <Legend iconType="circle" />
                      {topLabels.map((label, index) => (
                          <Line
                              key={label}
                              type="monotone"
                              dataKey={label}
                              stroke={COLORS[index % COLORS.length]}
                              strokeWidth={3}
                              dot={{ r: 4 }}
                              activeDot={{ r: 6 }}
                          />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>

            <div style={{ width: '100%', height: 300 }}>
              <h2 style={{ marginTop: 0, fontSize: '1.2rem' }}>Publications Per Year</h2>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={publicationCountData} >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis style={{fontSize: '.9rem'}} dataKey="year" />
                  <YAxis style={{fontSize: '.9rem'}} />
                  <Tooltip
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 2px 10px rgba(0,0,0,0.2)' }}
                  />
                  <Line
                      type="monotone"
                      dataKey="count"
                      stroke="#3b82f6"
                      strokeWidth={3}
                      dot={{ r: 6 }}
                      activeDot={{ r: 8 }}
                      name="Papers Published"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
