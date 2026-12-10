import React, { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { DatasetItem } from './DatasetItem';
import { Dataset } from '../types';
import { apiFetch } from '../services/api';

export const DatasetExplorer: React.FC = () => {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageLoading, setPageLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [overallTotalCount, setOverallTotalCount] = useState(0);
  const [facets, setFacets] = useState<Record<string, Record<string, number>>>({});
  const [facetTotals, setFacetTotals] = useState<Record<string, number>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);
  const [selectedYearBucket, setSelectedYearBucket] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [includeMulti, setIncludeMulti] = useState(false);
  const [pageSize, setPageSize] = useState(20);
  const [pageIndex, setPageIndex] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const showingSemantic = !!searchTerm.trim();
  const searching = showingSemantic && pageLoading;
  const effectiveTotalCount = totalCount;
  const visibleTotalCount = totalCount;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  useEffect(() => {
    const controller = new AbortController();
    setPageLoading(true);
    setError(null);
    // Debounce typing and cancel obsolete responses when filters or pages change.
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams({
        offset: String(pageIndex * pageSize), limit: String(pageSize),
        include_multi: String(includeMulti),
      });
      if (searchTerm.trim()) params.set('q', searchTerm.trim());
      if (selectedCategory) params.set('category', selectedCategory);
      if (selectedSubCategory) params.set('sub_category', selectedSubCategory);
      if (selectedCountry) params.set('country', selectedCountry);
      if (selectedYearBucket) params.set('year_bucket', selectedYearBucket);
      try {
        const response = await apiFetch(`/datasets?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error(`Request failed (${response.status})`);
        const data = await response.json();
        if (controller.signal.aborted) return;
        setDatasets(data.items || []);
        setTotalCount(data.total || 0);
        setOverallTotalCount(data.corpus_total || 0);
        setFacets(data.facets || {});
        setFacetTotals(data.facet_totals || {});
        setPageIndex(Math.floor((data.offset || 0) / pageSize));
      } catch (cause) {
        if (controller.signal.aborted) return;
        setError('Could not load matching datasets. Please try again.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setPageLoading(false);
        }
      }
    }, searchTerm.trim() ? 300 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [searchTerm, selectedCategory, selectedSubCategory, selectedCountry, selectedYearBucket, includeMulti, pageIndex, pageSize, refresh]);

  const handleSearch = (term: string) => { setSearchTerm(term); setPageIndex(0); };
  const handleCategoryChange = (value: string | null) => { setSelectedCategory(value); setSelectedSubCategory(null); setPageIndex(0); };
  const handleSubCategoryChange = (value: string | null) => { setSelectedSubCategory(value); setPageIndex(0); };
  const handleYearBucketChange = (value: string | null) => { setSelectedYearBucket(value); setPageIndex(0); };
  const handleCountryChange = (value: string | null) => { setSelectedCountry(value); setPageIndex(0); };
  const clearFilters = () => {
    setSearchTerm(''); setSelectedCategory(null); setSelectedSubCategory(null);
    setSelectedYearBucket(null); setSelectedCountry(null); setIncludeMulti(false); setPageIndex(0);
  };

  if (loading) {
    return (
      <div className="flex flex-col h-full items-center justify-center bg-white">
        <div className="animate-spin h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full mb-4"></div>
        <div className="text-xl text-gray-600">Loading datasets...</div>
        <div className="text-sm text-gray-400 mt-2">Preparing your dataset catalog…</div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-white overflow-hidden font-sans">
      {/* Left Sidebar */}
      <Sidebar 
        searchTerm={searchTerm}
        onSearchChange={handleSearch}
        onSearchSubmit={() => { setPageIndex(0); setRefresh(v => v + 1); }}
        
        selectedCategory={selectedCategory}
        onSelectCategory={handleCategoryChange}
        
        selectedSubCategory={selectedSubCategory}
        onSelectSubCategory={handleSubCategoryChange}

        selectedYearBucket={selectedYearBucket}
        onSelectYearBucket={handleYearBucketChange}

        selectedCountry={selectedCountry}
        onSelectCountry={handleCountryChange}
        
        categoryCounts={facets.category || {}}
        subCategoryCounts={facets.sub_category || {}}
        yearBucketCounts={facets.year_bucket || {}}
        countryCounts={facets.country || {}}
        facetTotals={facetTotals}
        includeMulti={includeMulti}
        onIncludeMultiChange={value => { setIncludeMulti(value); setPageIndex(0); }}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full bg-white min-w-0">
        {/* Header Stats */}
        <div className="p-6 border-b border-gray-100 bg-white flex justify-between items-center">
          <h1 className="text-xl text-gray-600">
            {searching ? (
              <span className="flex items-center gap-2">
                <span className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></span>
                Searching semantically...
              </span>
            ) : (
              <>
                Datasets:{' '}
                <span className="font-semibold text-gray-900">{visibleTotalCount}</span> total items
                {showingSemantic && (
                  <span className="ml-2 text-sm text-gray-400">
                    (ranked by relevance)
                  </span>
                )}
              </>
            )}
          </h1>
          {showingSemantic && !searching && (
            <span className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-full font-medium">
              Semantic ranking active
            </span>
          )}
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-6 bg-white" aria-busy={pageLoading}>
          {error && <div role="alert" className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-red-700">
            {error} <button onClick={() => setRefresh(v => v + 1)} className="underline">Retry</button>
          </div>}
          {showingSemantic && <p className="mb-4 text-sm text-gray-500">All datasets matching your filters, ordered by relevance. Counts reflect the selected filters.</p>}
          <div className="max-w-5xl space-y-4">
            {pageLoading && (
              <div className="text-sm text-gray-500">Loading page…</div>
            )}

            {!pageLoading && !error && datasets.map(dataset => (
              <DatasetItem key={dataset.id} dataset={dataset} />
            ))}

            {!pageLoading && !error && datasets.length === 0 && (
              <div className="text-center py-20 text-gray-500">
                <p className="text-lg">No datasets found matching your criteria.</p>
                <button 
                  onClick={clearFilters}
                  className="mt-4 text-blue-600 hover:underline"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>

          {/* Pagination */}
          <div className="max-w-5xl mt-8 pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-gray-600">
            <div className="flex items-center gap-3">
              <span className="text-gray-500">Per page</span>
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPageIndex(0); }}
                className="border border-gray-300 rounded px-2 py-1 bg-white"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <span className="text-gray-400">
                {showingSemantic ? (
                  <>Filtered: {effectiveTotalCount}</>
                ) : (
                  <>Total: {effectiveTotalCount} (of {overallTotalCount || effectiveTotalCount})</>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={pageIndex <= 0 || (pageLoading)}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                className="px-3 py-1.5 rounded border border-gray-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Prev
              </button>
              <span className="text-gray-600">
                Page <span className="font-semibold">{pageIndex + 1}</span> / {totalPages}
              </span>
              <button
                disabled={pageIndex >= totalPages - 1 || (pageLoading)}
                onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
                className="px-3 py-1.5 rounded border border-gray-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
