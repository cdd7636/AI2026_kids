import pandas as pd
import json
import os
import sys

def convert():
    csv_file = '전국어린이보호구역표준데이터.csv'
    output_file = 'data.json'
    
    if not os.path.exists(csv_file):
        print(f"Error: {csv_file} not found.")
        sys.exit(1)
        
    print(f"Loading {csv_file}...")
    
    # Try cp949 first, fallback to euc-kr
    try:
        df = pd.read_csv(csv_file, encoding='cp949')
    except Exception as e:
        print(f"cp949 failed ({e}), trying euc-kr...")
        df = pd.read_csv(csv_file, encoding='euc-kr')

    print(f"Total rows loaded: {len(df)}")
    
    data = []
    for idx, row in df.iterrows():
        try:
            lat = float(row['위도'])
            lng = float(row['경도'])
            if pd.isna(lat) or pd.isna(lng):
                continue
        except (ValueError, TypeError):
            continue

        # CCTV Y/N check
        cctv_raw = str(row.get('CCTV설치여부', 'N')).strip().upper()
        cctv = 'Y' if cctv_raw in ['Y', '예', '1', 'TRUE'] else 'N'

        # Address handling
        road_addr = str(row.get('소재지도로명주소', '')).strip()
        jibun_addr = str(row.get('소재지지번주소', '')).strip()
        if road_addr and road_addr != 'nan':
            addr = road_addr
        elif jibun_addr and jibun_addr != 'nan':
            addr = jibun_addr
        else:
            addr = '주소 정보 없음'

        # Road width handling
        width_raw = str(row.get('보호구역도로폭', '')).strip()
        if width_raw and width_raw != 'nan':
            road_width = f"{width_raw}m" if not width_raw.endswith('m') else width_raw
        else:
            road_width = '정보 없음'

        police = str(row.get('관할경찰서명', '')).strip()
        if not police or police == 'nan':
            police = '정보 없음'

        facility_type = str(row.get('시설종류', '')).strip()
        if not facility_type or facility_type == 'nan':
            facility_type = '기타'

        name = str(row.get('대상시설명', '')).strip()
        if not name or name == 'nan':
            name = '미지정 시설'

        item = {
            'id': idx + 1,
            'name': name,
            'type': facility_type,
            'addr': addr,
            'lat': lat,
            'lng': lng,
            'cctv': cctv,
            'road_width': road_width,
            'police': police
        }
        data.append(item)

    print(f"Valid records processed: {len(data)}")

    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=None)

    print(f"Saved to {output_file} successfully! File size: {os.path.getsize(output_file)/1024/1024:.2f} MB")

if __name__ == '__main__':
    convert()
