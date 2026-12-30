import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { BATTERY_GUIDE_TOPICS, type BatteryGuideTopic } from '../data/referenceLibrary';

type DevicePlatform = 'android' | 'ios' | 'desktop';

interface BatteryGuideViewProps {
  onStartBatteryCheck: (symptomText: string, platformLabel: string) => void;
}

export function BatteryGuideView({ onStartBatteryCheck }: BatteryGuideViewProps) {
  const [platform, setPlatform] = useState<DevicePlatform>('android');

  const platformLabel =
    platform === 'android' ? 'Android' : platform === 'ios' ? 'iPhone & iPad' : 'Windows & Mac';

  function getSteps(topic: BatteryGuideTopic): string[] {
    if (platform === 'android') return topic.androidSteps;
    if (platform === 'ios') return topic.iosSteps;
    return topic.desktopSteps;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#111827] [text-wrap:balance]">
            Battery-drain warning guide
          </h1>
          <p className="mt-2 text-base text-[#4B5563] max-w-2xl leading-relaxed">
            Pick your device to get exact settings steps for the most common background power warnings.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EAECEF] rounded-lg self-start md:self-auto">
          {(
            [
              { id: 'android', label: 'Android' },
              { id: 'ios', label: 'iPhone & iPad' },
              { id: 'desktop', label: 'Windows & Mac' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPlatform(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                platform === item.id
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden divide-y divide-[#EEF1F5]">
        {BATTERY_GUIDE_TOPICS.map((topic, index) => (
          <article key={topic.id} className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-2">
              <p className="text-xs font-medium text-[#6B7280] tabular-nums">
                {String(index + 1).padStart(2, '0')}. {topic.drainLevel}
              </p>
              <h2 className="text-xl font-semibold text-[#111827]">{topic.title}</h2>
              <p className="text-sm font-medium text-[#374151]">{topic.symptom}</p>
              <p className="pt-1 text-sm text-[#4B5563] leading-relaxed">
                {topic.whatIsHappening}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onStartBatteryCheck(`${topic.title}: ${topic.symptom}`, platformLabel)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                >
                  Check my specific warning
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 lg:pl-6 lg:border-l lg:border-[#EEF1F5]">
              <p className="text-xs font-medium text-[#6B7280] mb-3">
                Steps on {platformLabel}
              </p>
              <ol className="space-y-3 text-sm text-[#1F2937]">
                {getSteps(topic).map((step, sIdx) => (
                  <li key={sIdx} className="flex items-start gap-3">
                    <span className="mt-0.5 text-xs font-semibold text-[#6B7280] font-mono tabular-nums shrink-0">
                      {sIdx + 1}.
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
