---
title: 算法训练day6 -- 哈希表part02
date: 2026-07-09 22:00:00
tags: 
    - C#
    - 算法
categories: 
    - 日常算法训练记录
---

# day6 -- 哈希表part02

### 454.四数相加

- 力扣题目链接：[454. 四数相加 II - 力扣（LeetCode）](https://leetcode.cn/problems/4sum-ii/description/)
- 文章讲解：[第454题.四数相加II | 哈希表 | map | 统计查找 | 代码随想录](https://programmercarl.com/0454.%E5%9B%9B%E6%95%B0%E7%9B%B8%E5%8A%A0II.html)
- 视频讲解：[学透哈希表，map使用有技巧！LeetCode：454.四数相加II_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1Md4y1Q7Yh/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

```csharp
public class Solution {
    public int FourSumCount(int[] nums1, int[] nums2, int[] nums3, int[] nums4) {
        int n = nums1.Length;
        Dictionary<int, int> n12 = new Dictionary<int, int>(); //a,b两数之和 -- 出现的次数
        Dictionary<int, int> n34 = new Dictionary<int, int>(); //分治思想
        int count = 0;
        for (int i = 0; i < n; i++){ //记录n12
            for (int j = 0; j < n; j++){
                int tmp = nums1[i] + nums2[j];
                if (!n12.ContainsKey(tmp)){
                    n12.Add(tmp, 1);
                }
                else{
                    n12[tmp]++;
                }
            }
        }
        for (int i = 0; i < n; i++){ //记录n34
            for (int j = 0; j < n; j++){
                int tmp = nums3[i] + nums4[j];
                if (!n34.ContainsKey(tmp)){
                    n34.Add(tmp, 1);
                }
                else{
                    n34[tmp]++;
                }
            }
        }
        foreach (int i in n12.Keys){ //遍历计数
            if (n34.ContainsKey(-i)){
                count += n12[i] * n34[-i];
            }
        }
        return count;
    }
}
```

### 383.赎金信

- 力扣题目链接：[383. 赎金信 - 力扣（LeetCode）](https://leetcode.cn/problems/ransom-note/description/)
- 文章讲解：[383. 赎金信 | 哈希法 | 数组 | 代码随想录](https://programmercarl.com/0383.%E8%B5%8E%E9%87%91%E4%BF%A1.html)

---

很简单的记录和查找是否有匹配字母，只是运用了哈希表（Dictionary）降低了查找步骤的时间复杂度

```csharp
public class Solution {
    public bool CanConstruct(string ransomNote, string magazine) {
        Dictionary<char, int> h = new Dictionary<char, int>();
        foreach (char i in magazine){
            if (!h.ContainsKey(i)){
                h.Add(i, 1);
            }
            else{
                h[i]++;
            }
        }
        foreach (char i in ransomNote){
            if (!h.ContainsKey(i)){
                return false;
            }
            else{
                h[i]--;
                if (h[i] == 0){
                    h.Remove(i);
                }
            }
        }
        return true;
    }
}

```

### 15.三数之和

- 力扣题目链接：[15. 三数之和 - 力扣（LeetCode）](https://leetcode.cn/problems/3sum/description/)
- 文章讲解：[第15题. 三数之和 | 双指针 | 哈希法 | 去重 | 代码随想录](https://programmercarl.com/0015.%E4%B8%89%E6%95%B0%E4%B9%8B%E5%92%8C.html)
- 视频讲解：[梦破碎的地方！| LeetCode：15.三数之和_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1GW4y127qo/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

如果用哈希法做此题，去重操作会十分繁琐，容易超时，故有

#### 双指针做法：

```csharp
public class Solution {
    public IList<IList<int>> ThreeSum(int[] nums) {
        List<IList<int>> ans = new List<IList<int>>(); //List继承IList接口
        Array.Sort(nums);
        for (int i = 0; i < nums.Length - 2; i++){

            if (nums[i] > 0){
                break;
            } //剪枝

            //去重第一个数字
            if(i > 0 && nums[i] == nums[i - 1]) continue; // 注意不能是nums[i] == nums[i + 1]哦

            int right = nums.Length - 1;
            int left = i + 1;
            while(left < right){

                int sum = nums[i] + nums[left] + nums[right];
                if (sum > 0){
                    right--;
                }
                else if (sum < 0){
                    left++;
                }
                else{  //sum == 0
                    ans.Add(new List<int>{nums[i], nums[left], nums[right]});
                    //去重后两个数字
                    left++;
                    right--; //不可能只变动一个还有正解
                    while(left < right && nums[left] == nums[left - 1]) left++; 
                    while(left < right && nums[right] == nums[right + 1]) right--; //left<right确保不会一直加或者一直减到越界
                }
            }
        }
        return ans;
    }
}
```

较为复杂，详见讲解

### 18.四数之和

- 力扣题目链接：[18. 四数之和 - 力扣（LeetCode）](https://leetcode.cn/problems/4sum/description/)
- 文章讲解：[第18题. 四数之和 | 双指针法 | 剪枝去重 | 代码随想录](https://programmercarl.com/0018.%E5%9B%9B%E6%95%B0%E4%B9%8B%E5%92%8C.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频讲解：[难在去重和剪枝！| LeetCode：18. 四数之和_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1DS4y147US/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

三数之和多加一层for循环

```csharp
public class Solution {
    public IList<IList<int>> FourSum(int[] nums, int target) {
        //先排序
        Array.Sort(nums);
        List<IList<int>> ans = new List<IList<int>>();
        for (int i = 0; i < nums.Length - 3; i++){
            //去重第一个数字
            if (i > 0 && nums[i] == nums[i - 1]){
                continue;
            }
            for (int j = i + 1; j < nums.Length - 2; j++){
                //去重第二个数字
                if (j > i + 1 && nums[j] == nums[j - 1]){
                    continue;
                }
                int left = j + 1;
                int right = nums.Length - 1;
                while(left < right){
                    long sum = (long)nums[i] + nums[j] + nums[left] + nums[right];
                    if (sum < target){
                        left++;
                    }
                    else if (sum > target){
                        right--;
                    }
                    else{  //sum == target
                        ans.Add(new List<int>{nums[i], nums[j], nums[left], nums[right]});
                        //去重后两个数字
                        left++;
                        right--;
                        while (left < right && nums[left] == nums[left - 1]) left++;
                        while (left < right && nums[right] == nums[right + 1]) right--;
                    }
                }
            }
        }
        return ans;
    }
}
```
